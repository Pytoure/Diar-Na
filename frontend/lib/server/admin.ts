import "server-only";
import bcrypt from "bcryptjs";
import { createHash, timingSafeEqual } from "node:crypto";
import { db } from "./db";
import { ApiError } from "./http";
import { AdminLog, User } from "./models";
import { rateLimit } from "./rateLimit";
import type { SessionUser } from "./auth";

/** Super-admin : défini par les variables d'environnement, ne peut être ni rétrogradé ni supprimé. */
export const superAdminEmail = () => (process.env.ADMIN_EMAIL || "tourebirame07@gmail.com").trim().toLowerCase();
const superAdminPassword = () => {
  const p = process.env.ADMIN_PASSWORD;
  return p && p.length >= 12 ? p : null;
};
export const isSuperAdmin = (email?: string | null) => Boolean(email) && email!.toLowerCase() === superAdminEmail();

// Empreinte factice : un échec prend le même temps qu'un vrai contrôle de mot de passe.
const DUMMY_HASH = bcrypt.hashSync("diar-na-admin-inexistant", 12);

const sameSecret = (a: string, b: string) => {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
};

/**
 * Connexion à l'espace admin. Le super-admin est vérifié contre ADMIN_PASSWORD (et son compte est
 * créé / resynchronisé au passage) ; les autres admins utilisent le mot de passe de leur compte.
 */
export async function adminLogin(emailInput: string, password: string, ip: string) {
  const email = emailInput.trim().toLowerCase();
  const byIp = rateLimit(`admin-ip:${ip}`, 5, 15 * 60 * 1000);
  const byEmail = rateLimit(`admin-email:${email}`, 5, 15 * 60 * 1000);
  if (!byIp.ok || !byEmail.ok) throw new ApiError(429, "Trop de tentatives, réessaie dans 15 minutes.");
  await db();

  if (isSuperAdmin(email)) {
    const expected = superAdminPassword();
    if (!expected) throw new ApiError(503, "Espace admin non configuré : ajoute ADMIN_PASSWORD (12 caractères minimum) sur Render.");
    if (!sameSecret(password, expected)) {
      await bcrypt.compare(password, DUMMY_HASH); // temps constant
      throw new ApiError(401, "Identifiants incorrects");
    }
    let user = await User.findOne({ email }).select("+passwordHash nom role status tokenVersion");
    const passwordHash = user && (await bcrypt.compare(password, user.passwordHash ?? "")) ? user.passwordHash : await bcrypt.hash(password, 12);
    if (!user) user = await User.create({ nom: "Administrateur", email, role: "admin", passwordHash });
    else await User.updateOne({ _id: user._id }, { $set: { role: "admin", status: "active", passwordHash } });
    await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
    return { id: String(user._id), tokenVersion: user.tokenVersion ?? 0, nom: user.nom };
  }

  const user = await User.findOne({ email }).select("+passwordHash nom role status tokenVersion");
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok || user.role !== "admin") throw new ApiError(401, "Identifiants incorrects");
  if (user.status === "banned") throw new ApiError(403, "Ce compte est suspendu.");
  await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
  return { id: String(user._id), tokenVersion: user.tokenVersion ?? 0, nom: user.nom };
}

/** Trace chaque action d'un admin (qui, quoi, sur quoi, d'où). */
export async function logAdmin(actor: SessionUser, action: string, targetType: string, targetId: string, details = "", ip = "") {
  await AdminLog.create({ actor: actor.email ?? actor.nom, action, targetType, targetId, details: details.slice(0, 500), ip });
}

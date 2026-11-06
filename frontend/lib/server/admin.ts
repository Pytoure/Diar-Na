import "server-only";
import bcrypt from "bcryptjs";
import { createHash, timingSafeEqual } from "node:crypto";
import { db } from "./db";
import { ApiError } from "./http";
import { AdminLog, User } from "./models";
import { rateLimit } from "./rateLimit";
import type { SessionUser } from "./auth";

/**
 * Lit une variable d'environnement en pardonnant les erreurs de saisie courantes dans Render :
 * espaces ou retour à la ligne autour, guillemets, ou « NOM=valeur » collé dans le champ valeur.
 */
export function envValue(key: string) {
  let v = (process.env[key] ?? "").trim();
  if (v.toUpperCase().startsWith(`${key}=`)) v = v.slice(key.length + 1).trim();
  if (v.length >= 2 && (v[0] === '"' || v[0] === "'") && v.at(-1) === v[0]) v = v.slice(1, -1);
  return v;
}

/** Super-admin : défini par les variables d'environnement, ne peut être ni rétrogradé ni supprimé. */
export const superAdminEmail = () => (envValue("ADMIN_EMAIL") || "tourebirame07@gmail.com").toLowerCase();
export const superAdminPassword = () => {
  const p = envValue("ADMIN_PASSWORD");
  return p.length >= 12 ? p : null;
};
export const isSuperAdmin = (email?: string | null) => Boolean(email) && email!.trim().toLowerCase() === superAdminEmail();

// Empreinte factice : un échec prend le même temps qu'un vrai contrôle de mot de passe.
const DUMMY_HASH = bcrypt.hashSync("diar-na-admin-inexistant", 12);

const mask = (email: string) => email.replace(/^(.{3}).*(@.*)$/, "$1…$2");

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
    // Le clavier du téléphone ou le gestionnaire de mots de passe ajoute parfois un espace final.
    if (!sameSecret(password, expected) && !sameSecret(password.trim(), expected)) {
      await bcrypt.compare(password, DUMMY_HASH); // temps constant
      // Diagnostic dans les logs Render (jamais le mot de passe lui-même).
      console.warn(`[admin] connexion super-admin refusée : mot de passe différent de ADMIN_PASSWORD (saisi : ${password.length} caractères, attendu : ${expected.length}).`);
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
  if (!user || !ok || user.role !== "admin") {
    console.warn(`[admin] connexion refusée pour un email qui n'est pas le super-admin (ADMIN_EMAIL attendu : ${mask(superAdminEmail())}) : ${!user ? "aucun compte" : !ok ? "mauvais mot de passe" : "compte non admin"}.`);
    throw new ApiError(401, "Identifiants incorrects");
  }
  if (user.status === "banned") throw new ApiError(403, "Ce compte est suspendu.");
  await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
  return { id: String(user._id), tokenVersion: user.tokenVersion ?? 0, nom: user.nom };
}

/** Trace chaque action d'un admin (qui, quoi, sur quoi, d'où). */
export async function logAdmin(actor: SessionUser, action: string, targetType: string, targetId: string, details = "", ip = "") {
  await AdminLog.create({ actor: actor.email ?? actor.nom, action, targetType, targetId, details: details.slice(0, 500), ip });
}

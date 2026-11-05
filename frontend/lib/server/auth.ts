import "server-only";
import { cookies } from "next/headers";
import { db } from "./db";
import { ApiError } from "./http";
import { User } from "./models";
import { SESSION_COOKIE, sessionCookieOptions, signSession, verifySession } from "./session";

export type SessionUser = {
  id: string;
  nom: string;
  tel: string;
  email: string | null;
  role: "user" | "admin";
  /** Compte complet : email universitaire renseigné (ou compte admin). */
  verified: boolean;
};

/** Utilisateur connecté (session valide, non révoquée, compte actif), sinon null. */
export async function currentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySession(token);
  if (!session) return null;
  await db();
  const user = await User.findById(session.userId).select("nom tel email role status tokenVersion").lean();
  if (!user || (user.tokenVersion ?? 0) !== session.tokenVersion || user.status === "banned") return null;
  const role = user.role === "admin" ? "admin" : "user";
  return { id: String(user._id), nom: user.nom, tel: user.tel ?? "", email: user.email ?? null, role, verified: role === "admin" || Boolean(user.email) };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) throw new ApiError(401, "Connecte-toi pour continuer");
  return user;
}

/** Réservé aux étudiants qui ont renseigné leur email @univ-thies.sn. */
export async function requireVerified(): Promise<SessionUser> {
  const user = await requireUser();
  if (!user.verified) throw new ApiError(403, "Ajoute ton email universitaire @univ-thies.sn pour continuer.");
  return user;
}

/** Espace admin : rôle relu en base à chaque requête (une rétrogradation est immédiate). */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") throw new ApiError(403, "Accès réservé aux administrateurs");
  return user;
}

export async function startSession(userId: string, tokenVersion: number) {
  (await cookies()).set(SESSION_COOKIE, await signSession(userId, tokenVersion), sessionCookieOptions());
}

export async function endSession() {
  (await cookies()).set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
}

import "server-only";
import { cookies } from "next/headers";
import { db } from "./db";
import { ApiError } from "./http";
import { User } from "./models";
import { SESSION_COOKIE, sessionCookieOptions, signSession, verifySession } from "./session";

export type SessionUser = { id: string; nom: string; tel: string };

/** Utilisateur connecté (session valide ET non révoquée), sinon null. */
export async function currentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySession(token);
  if (!session) return null;
  await db();
  const user = await User.findById(session.userId).select("nom tel tokenVersion").lean();
  if (!user || (user.tokenVersion ?? 0) !== session.tokenVersion) return null;
  return { id: String(user._id), nom: user.nom, tel: user.tel };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) throw new ApiError(401, "Connecte-toi pour continuer");
  return user;
}

export async function startSession(userId: string, tokenVersion: number) {
  (await cookies()).set(SESSION_COOKIE, await signSession(userId, tokenVersion), sessionCookieOptions());
}

export async function endSession() {
  (await cookies()).set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
}

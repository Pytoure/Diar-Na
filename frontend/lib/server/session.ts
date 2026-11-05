import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { env } from "./env";

// Session = jeton signé (HS256) dans un cookie httpOnly : illisible par le JavaScript de la page,
// impossible à falsifier sans AUTH_SECRET, jamais envoyé depuis un autre site (SameSite=Lax).
export const SESSION_COOKIE = "dn_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 jours

const key = () => new TextEncoder().encode(env().AUTH_SECRET);

export async function signSession(userId: string, tokenVersion: number): Promise<string> {
  return new SignJWT({ tv: tokenVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(key());
}

/** { userId, tokenVersion } si le jeton est valide et non expiré, sinon null. */
export async function verifySession(token: string | undefined | null) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || !/^[a-f\d]{24}$/.test(payload.sub)) return null;
    return { userId: payload.sub, tokenVersion: typeof payload.tv === "number" ? payload.tv : 0 };
  } catch {
    return null;
  }
}

export const sessionCookieOptions = () => ({
  httpOnly: true,
  secure: env().isProd,
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_MAX_AGE,
});

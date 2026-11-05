import bcrypt from "bcryptjs";
import { startSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { ApiError, assertSameOrigin, clientIp, handler, json, readJson } from "@/lib/server/http";
import { User } from "@/lib/server/models";
import { rateLimit } from "@/lib/server/rateLimit";
import { loginSchema } from "@/lib/validation";

// Empreinte factice : un identifiant inconnu prend autant de temps qu'un mauvais mot de passe.
const DUMMY_HASH = bcrypt.hashSync("diar-na-compte-inexistant", 12);
const WRONG = "Identifiants incorrects";

export const POST = handler(async (req: Request) => {
  assertSameOrigin(req);
  const byIp = rateLimit(`login-ip:${clientIp(req)}`, 20, 15 * 60 * 1000);
  if (!byIp.ok) throw new ApiError(429, "Trop de tentatives, réessaie dans quelques minutes.", { "Retry-After": String(byIp.retryAfter) });

  const parsed = loginSchema.safeParse(await readJson(req));
  if (!parsed.success) throw new ApiError(401, WRONG);
  const { identifiant, password } = parsed.data;

  // Anti force brute : 5 essais par compte toutes les 15 minutes.
  const key = identifiant.email ?? identifiant.tel;
  const byAccount = rateLimit(`login-id:${key}`, 5, 15 * 60 * 1000);
  if (!byAccount.ok) throw new ApiError(429, "Trop de tentatives pour ce compte, réessaie dans quelques minutes.", { "Retry-After": String(byAccount.retryAfter) });

  await db();
  const user = await User.findOne(identifiant).select("+passwordHash nom tel email role status banReason tokenVersion");
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw new ApiError(401, WRONG);
  if (user.status === "banned") throw new ApiError(403, `Ce compte est suspendu${user.banReason ? ` : ${user.banReason}` : ""}. Contacte l'équipe Diar na.`);

  await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
  await startSession(String(user._id), user.tokenVersion ?? 0);
  return json({ user: { id: String(user._id), nom: user.nom }, hasEmail: Boolean(user.email) || user.role === "admin", role: user.role });
});

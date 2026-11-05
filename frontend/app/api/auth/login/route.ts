import bcrypt from "bcryptjs";
import { startSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { ApiError, assertSameOrigin, clientIp, handler, json, readJson } from "@/lib/server/http";
import { User } from "@/lib/server/models";
import { rateLimit } from "@/lib/server/rateLimit";
import { loginSchema } from "@/lib/validation";

// Empreinte factice : un numéro inconnu prend autant de temps qu'un mauvais mot de passe
// (on ne peut pas deviner quels numéros ont un compte en mesurant le temps de réponse).
const DUMMY_HASH = bcrypt.hashSync("diar-na-compte-inexistant", 12);
const WRONG = "Numéro ou mot de passe incorrect";

export const POST = handler(async (req: Request) => {
  assertSameOrigin(req);
  const ip = clientIp(req);
  const byIp = rateLimit(`login-ip:${ip}`, 20, 15 * 60 * 1000);
  if (!byIp.ok) throw new ApiError(429, "Trop de tentatives, réessaie dans quelques minutes.", { "Retry-After": String(byIp.retryAfter) });

  const body = await readJson(req);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) throw new ApiError(401, WRONG);
  const { tel, password } = parsed.data;

  // Anti force brute : 5 essais par numéro toutes les 15 minutes.
  const byTel = rateLimit(`login-tel:${tel}`, 5, 15 * 60 * 1000);
  if (!byTel.ok) throw new ApiError(429, "Trop de tentatives pour ce numéro, réessaie dans quelques minutes.", { "Retry-After": String(byTel.retryAfter) });

  await db();
  const user = await User.findOne({ tel }).select("+passwordHash nom tel tokenVersion");
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw new ApiError(401, WRONG);

  await startSession(String(user._id), user.tokenVersion ?? 0);
  return json({ user: { id: String(user._id), nom: user.nom, tel: user.tel } });
});

import bcrypt from "bcryptjs";
import { startSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { ApiError, assertSameOrigin, clientIp, handler, json, readJson } from "@/lib/server/http";
import { User } from "@/lib/server/models";
import { rateLimit } from "@/lib/server/rateLimit";
import { registerSchema } from "@/lib/validation";

export const POST = handler(async (req: Request) => {
  assertSameOrigin(req);
  const limit = rateLimit(`register:${clientIp(req)}`, 5, 60 * 60 * 1000);
  if (!limit.ok) throw new ApiError(429, "Trop de comptes créés depuis cet appareil, réessaie plus tard.", { "Retry-After": String(limit.retryAfter) });

  const { nom, tel, password } = registerSchema.parse(await readJson(req));
  await db();
  if (await User.exists({ tel })) throw new ApiError(409, "Ce numéro a déjà un compte. Connecte-toi.");

  const user = await User.create({ nom, tel, passwordHash: await bcrypt.hash(password, 12) });
  await startSession(String(user._id), user.tokenVersion ?? 0);
  return json({ user: { id: String(user._id), nom: user.nom, tel: user.tel } }, 201);
});

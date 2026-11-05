import { z } from "zod";
import { adminLogin } from "@/lib/server/admin";
import { startSession } from "@/lib/server/auth";
import { assertSameOrigin, clientIp, handler, json, readJson } from "@/lib/server/http";

const schema = z.object({ email: z.string().trim().max(120), password: z.string().min(1).max(200) });

export const POST = handler(async (req: Request) => {
  assertSameOrigin(req);
  const { email, password } = schema.parse(await readJson(req));
  const admin = await adminLogin(email, password, clientIp(req));
  await startSession(admin.id, admin.tokenVersion);
  return json({ ok: true, nom: admin.nom });
});

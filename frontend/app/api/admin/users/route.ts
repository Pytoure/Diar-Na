import { requireAdmin } from "@/lib/server/auth";
import { adminCreateUser, createUserSchema } from "@/lib/server/adminActions";
import { assertSameOrigin, clientIp, handler, json, readJson } from "@/lib/server/http";

export const POST = handler(async (req: Request) => {
  assertSameOrigin(req);
  const admin = await requireAdmin();
  const id = await adminCreateUser(admin, createUserSchema.parse(await readJson(req)), clientIp(req));
  return json({ id }, 201);
});

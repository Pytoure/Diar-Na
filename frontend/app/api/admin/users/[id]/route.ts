import { requireAdmin } from "@/lib/server/auth";
import { adminDeleteUser, adminUserAction, userActionSchema } from "@/lib/server/adminActions";
import { assertSameOrigin, clientIp, handler, json, readJson } from "@/lib/server/http";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  assertSameOrigin(req);
  const admin = await requireAdmin();
  await adminUserAction(admin, (await params).id, userActionSchema.parse(await readJson(req)), clientIp(req));
  return json({ ok: true });
});

export const DELETE = handler(async (req: Request, { params }: Ctx) => {
  assertSameOrigin(req);
  const admin = await requireAdmin();
  await adminDeleteUser(admin, (await params).id, clientIp(req));
  return json({ ok: true });
});

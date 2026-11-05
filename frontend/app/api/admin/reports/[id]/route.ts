import { requireAdmin } from "@/lib/server/auth";
import { adminReportAction, reportActionSchema } from "@/lib/server/adminActions";
import { assertSameOrigin, clientIp, handler, json, readJson } from "@/lib/server/http";

export const PATCH = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req);
  const admin = await requireAdmin();
  await adminReportAction(admin, (await params).id, reportActionSchema.parse(await readJson(req)), clientIp(req));
  return json({ ok: true });
});

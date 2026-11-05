import { requireAdmin } from "@/lib/server/auth";
import { adminDeleteListing, adminListingAction, listingActionSchema } from "@/lib/server/adminActions";
import { assertSameOrigin, clientIp, handler, json, readJson } from "@/lib/server/http";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  assertSameOrigin(req);
  const admin = await requireAdmin();
  await adminListingAction(admin, (await params).id, listingActionSchema.parse(await readJson(req)), clientIp(req));
  return json({ ok: true });
});

export const DELETE = handler(async (req: Request, { params }: Ctx) => {
  assertSameOrigin(req);
  const admin = await requireAdmin();
  await adminDeleteListing(admin, (await params).id, clientIp(req));
  return json({ ok: true });
});

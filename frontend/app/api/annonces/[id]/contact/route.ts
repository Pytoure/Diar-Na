import { requireVerified } from "@/lib/server/auth";
import { assertSameOrigin, handler, json } from "@/lib/server/http";
import { recordContact } from "@/lib/server/listings";

// Clic sur « Contacter sur WhatsApp » (statistique pour le vendeur et le tableau de bord).
export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req);
  const user = await requireVerified();
  await recordContact((await params).id, user);
  return json({ ok: true });
});

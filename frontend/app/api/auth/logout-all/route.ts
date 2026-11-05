import { endSession, requireUser } from "@/lib/server/auth";
import { assertSameOrigin, handler, json } from "@/lib/server/http";
import { User } from "@/lib/server/models";

// Déconnecte tous les appareils : les jetons existants deviennent invalides.
export const POST = handler(async (req: Request) => {
  assertSameOrigin(req);
  const user = await requireUser();
  await User.updateOne({ _id: user.id }, { $inc: { tokenVersion: 1 } });
  await endSession();
  return json({ ok: true });
});

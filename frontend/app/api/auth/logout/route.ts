import { endSession } from "@/lib/server/auth";
import { assertSameOrigin, handler, json } from "@/lib/server/http";

export const POST = handler(async (req: Request) => {
  assertSameOrigin(req);
  await endSession();
  return json({ ok: true });
});

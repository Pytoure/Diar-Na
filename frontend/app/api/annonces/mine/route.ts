import { requireUser } from "@/lib/server/auth";
import { handler, json } from "@/lib/server/http";
import { listMine } from "@/lib/server/listings";

export const GET = handler(async () => {
  const user = await requireUser();
  return json({ items: await listMine(user.id) });
});

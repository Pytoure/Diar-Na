import { handler, json } from "@/lib/server/http";
import { toBytes } from "@/lib/server/bytes";
import { getImage } from "@/lib/server/listings";

// Photos servies depuis la base, mises en cache un an : leur identifiant change à chaque nouvelle photo.
export const GET = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const size = new URL(req.url).searchParams.get("size") === "thumb" ? "thumb" : "full";
  const img = await getImage(id, size);
  const data = toBytes(img?.[size]);
  if (!img || !data?.length) return json({ error: "Photo introuvable" }, 404);
  return new Response(data as BodyInit, {
    headers: {
      "Content-Type": img.contentType || "image/webp",
      "Content-Length": String(data.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
});

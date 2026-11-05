import { requireVerified } from "@/lib/server/auth";
import { ApiError, assertSameOrigin, handler, json } from "@/lib/server/http";
import { createListing, listByIds, listListings } from "@/lib/server/listings";
import { rateLimit } from "@/lib/server/rateLimit";
import { listQuerySchema, listingSchema } from "@/lib/validation";
import { MAX_PHOTOS } from "@/lib/constants";

// Liste paginée (recherche, catégorie, lieu) ou, avec ?ids=a,b,c, les annonces mises en favori.
export const GET = handler(async (req: Request) => {
  const params = new URL(req.url).searchParams;
  const ids = params.get("ids");
  if (ids !== null) return json({ items: await listByIds(ids.split(",")), nextCursor: null });
  const query = listQuerySchema.parse(Object.fromEntries(params));
  return json(await listListings(query));
});

// Publication : formulaire multipart (champs + 1 à 4 photos).
export const POST = handler(async (req: Request) => {
  assertSameOrigin(req);
  const user = await requireVerified(); // email @univ-thies.sn vérifié
  const limit = rateLimit(`publish:${user.id}`, 20, 24 * 60 * 60 * 1000);
  if (!limit.ok) throw new ApiError(429, "Tu as publié beaucoup d'annonces aujourd'hui, réessaie demain.");

  const length = Number(req.headers.get("content-length") || 0);
  if (length > (MAX_PHOTOS * 8 + 1) * 1024 * 1024) throw new ApiError(413, "Envoi trop volumineux");
  const form = await req.formData().catch(() => {
    throw new ApiError(400, "Formulaire invalide");
  });
  const input = listingSchema.parse({
    titre: form.get("titre"),
    prix: form.get("prix"),
    categorie: form.get("categorie"),
    etat: form.get("etat"),
    localisation: form.get("localisation"),
    description: form.get("description") ?? "",
  });
  const files = form.getAll("photos").filter((f): f is File => f instanceof File);
  const id = await createListing(user, input, files);
  return json({ id }, 201);
});

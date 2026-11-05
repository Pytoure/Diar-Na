import { currentUser, requireUser } from "@/lib/server/auth";
import { ApiError, assertSameOrigin, handler, json, readJson } from "@/lib/server/http";
import { deleteListing, getListing, updateListing } from "@/lib/server/listings";
import { listingPatchSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler(async (_req: Request, { params }: Ctx) => {
  const { id } = await params;
  const listing = await getListing(id, await currentUser());
  if (!listing) throw new ApiError(404, "Annonce introuvable");
  return json({ listing });
});

// Modification : JSON (champs, statut) ou multipart (champs + photos conservées/ajoutées).
export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  assertSameOrigin(req);
  const user = await requireUser();
  const { id } = await params;
  const type = req.headers.get("content-type") || "";

  if (type.includes("multipart/form-data")) {
    const form = await req.formData();
    const field = (k: string) => (form.has(k) ? form.get(k) : undefined);
    const patch = listingPatchSchema.parse({
      titre: field("titre"),
      prix: field("prix"),
      categorie: field("categorie"),
      etat: field("etat"),
      localisation: field("localisation"),
      description: field("description"),
    });
    let keep: string[] = [];
    try {
      const parsed = JSON.parse(String(form.get("keep") ?? "[]"));
      keep = Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      throw new ApiError(400, "Photos invalides");
    }
    const added = form.getAll("photos").filter((f): f is File => f instanceof File);
    await updateListing(id, user, patch, { keep, added });
  } else {
    await updateListing(id, user, listingPatchSchema.parse(await readJson(req)));
  }
  return json({ listing: await getListing(id, user) });
});

export const DELETE = handler(async (req: Request, { params }: Ctx) => {
  assertSameOrigin(req);
  const user = await requireUser();
  const { id } = await params;
  await deleteListing(id, user);
  return json({ ok: true });
});

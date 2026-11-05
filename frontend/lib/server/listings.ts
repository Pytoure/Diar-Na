import "server-only";
import mongoose from "mongoose";
import { MAX_PHOTOS, PAGE_SIZE, type Status } from "../constants";
import type { ListingInput, ListingPatch } from "../validation";
import type { SessionUser } from "./auth";
import { db } from "./db";
import { ApiError } from "./http";
import { processPhoto } from "./images";
import { rateLimit } from "./rateLimit";
import { Annonce, AnnonceImage, searchable, type AnnonceDoc } from "./models";

export type ListingCard = {
  id: string;
  titre: string;
  prix: number;
  categorie: string;
  etat: string;
  localisation: string;
  statut: Status;
  cover: string;
  photos: number;
  createdAt: string;
};

export type ListingDetail = ListingCard & {
  description: string;
  images: string[];
  vendeurNom: string;
  isOwner: boolean;
  /** Masquée par la modération (visible seulement de son vendeur). */
  hidden: boolean;
  /** Numéro du vendeur : uniquement pour les étudiants vérifiés (anti-aspiration des numéros). */
  whatsapp: string | null;
};

const CARD_FIELDS = "titre prix categorie etat localisation statut images createdAt";

const toCard = (a: Pick<AnnonceDoc, "_id" | "titre" | "prix" | "categorie" | "etat" | "localisation" | "statut" | "images" | "createdAt">): ListingCard => ({
  id: String(a._id),
  titre: a.titre,
  prix: a.prix,
  categorie: a.categorie,
  etat: a.etat,
  localisation: a.localisation,
  statut: a.statut as Status,
  cover: String(a.images?.[0] ?? ""),
  photos: a.images?.length ?? 0,
  createdAt: new Date(a.createdAt).toISOString(),
});

/** Seul le vendeur peut modifier ou supprimer son annonce. */
export const canEdit = (annonce: { owner: unknown }, userId: string | null | undefined) =>
  Boolean(userId) && String(annonce.owner) === userId;

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const isId = (id: string) => /^[a-f\d]{24}$/i.test(id);

/**
 * Opérateurs construits par l'application, marqués « de confiance » : ils restent valides même si
 * sanitizeFilter de Mongoose est un jour activé (la marque se lit sur l'objet opérateur lui-même).
 */
const op = <T extends object>(o: T): T => mongoose.trusted(o) as T;
export const idsIn = (ids: (string | mongoose.Types.ObjectId)[]) => op({ $in: ids.map((i) => new mongoose.Types.ObjectId(String(i))) });

/** Filtre de la liste publique (fonction pure, testée avec le vrai sanitizeFilter de Mongoose). */
export function buildListFilter({ q, categorie, localisation, cursor }: { q?: string; categorie?: string; localisation?: string; cursor?: string }) {
  const filter: Record<string, unknown> = { statut: op({ $in: ["disponible", "reserve"] }), hidden: op({ $ne: true }) };
  if (categorie) filter.categorie = categorie;
  if (localisation) filter.localisation = localisation;
  if (q) {
    // Tous les mots doivent apparaître (titre ou description), sans tenir compte des accents.
    const words = searchable(q).split(/\s+/).filter(Boolean).slice(0, 6);
    if (words.length) filter.$and = words.map((w) => ({ search: op({ $regex: escapeRegex(w) }) }));
  }
  if (cursor) {
    const [ms, id] = cursor.split("_");
    const at = new Date(Number(ms));
    filter.$or = [{ createdAt: op({ $lt: at }) }, { createdAt: at, _id: op({ $lt: new mongoose.Types.ObjectId(id) }) }];
  }
  return filter;
}

// ---------------- Lecture ----------------

export async function listListings({
  q,
  categorie,
  localisation,
  cursor,
  limit = PAGE_SIZE,
}: { q?: string; categorie?: string; localisation?: string; cursor?: string; limit?: number }) {
  await db();
  const docs = await Annonce.find(buildListFilter({ q, categorie, localisation, cursor }))
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit + 1)
    .select(CARD_FIELDS)
    .lean();
  const page = docs.slice(0, limit);
  const last = page[page.length - 1];
  return {
    items: page.map(toCard),
    nextCursor: docs.length > limit && last ? `${new Date(last.createdAt).getTime()}_${last._id}` : null,
  };
}

/** Pour les favoris : annonces encore existantes, dans l'ordre demandé. */
export async function listByIds(ids: string[]) {
  const valid = [...new Set(ids.filter(isId))].slice(0, 60);
  if (!valid.length) return [];
  await db();
  const docs = await Annonce.find({ _id: idsIn(valid), hidden: op({ $ne: true }) }).select(CARD_FIELDS).lean();
  const byId = new Map(docs.map((d) => [String(d._id), d]));
  return valid.map((id) => byId.get(id)).filter(Boolean).map((d) => toCard(d!));
}

export async function listMine(userId: string) {
  await db();
  const docs = await Annonce.find({ owner: userId }).sort({ createdAt: -1 }).select(CARD_FIELDS).lean();
  return docs.map(toCard);
}

export async function getListing(id: string, viewer: SessionUser | null): Promise<ListingDetail | null> {
  if (!isId(id)) return null;
  await db();
  const a = await Annonce.findById(id).lean();
  if (!a) return null;
  const isOwner = canEdit(a, viewer?.id);
  if (a.hidden && !isOwner) return null;
  return {
    ...toCard(a),
    description: a.description ?? "",
    images: (a.images ?? []).map(String),
    vendeurNom: a.vendeurNom,
    isOwner,
    hidden: Boolean(a.hidden),
    whatsapp: viewer?.verified ? a.whatsapp : null,
  };
}

// ---------------- Statistiques d'audience ----------------

/** Une vue par visiteur et par annonce toutes les 6 h (le vendeur et les robots ne comptent pas). */
export async function recordView(id: string, visitorKey: string) {
  if (!isId(id) || !rateLimit(`view:${id}:${visitorKey}`, 1, 6 * 60 * 60 * 1000).ok) return;
  await db();
  await Annonce.updateOne({ _id: id }, { $inc: { views: 1 } });
}

/** Clic sur « Contacter » : un par étudiant et par annonce et par jour. */
export async function recordContact(id: string, user: SessionUser) {
  if (!isId(id) || !rateLimit(`contact:${id}:${user.id}`, 1, 24 * 60 * 60 * 1000).ok) return;
  await db();
  await Annonce.updateOne({ _id: id, owner: op({ $ne: new mongoose.Types.ObjectId(user.id) }) }, { $inc: { contacts: 1 } });
}

export async function getImage(id: string, size: "full" | "thumb") {
  if (!isId(id)) return null;
  await db();
  return AnnonceImage.findById(id).select(`${size} contentType updatedAt annonce`).lean();
}

// ---------------- Écriture ----------------

async function storePhotos(files: File[], ownerId: string) {
  // Toutes les photos sont validées AVANT d'écrire quoi que ce soit.
  const processed = [];
  for (const f of files) processed.push(await processPhoto(f));
  const docs = await AnnonceImage.insertMany(processed.map((p) => ({ ...p, owner: ownerId })));
  return docs.map((d) => d._id);
}

export async function createListing(user: SessionUser, input: ListingInput, files: File[]) {
  if (files.length < 1) throw new ApiError(400, "Ajoute au moins une photo");
  if (files.length > MAX_PHOTOS) throw new ApiError(400, `${MAX_PHOTOS} photos maximum`);
  await db();
  const imageIds = await storePhotos(files, user.id);
  try {
    const annonce = await Annonce.create({
      ...input,
      images: imageIds,
      owner: user.id,
      vendeurNom: user.nom,
      whatsapp: user.tel, // toujours le numéro du compte : impossible de publier au nom d'un autre
      statut: "disponible",
    });
    await AnnonceImage.updateMany({ _id: idsIn(imageIds) }, { annonce: annonce._id });
    return String(annonce._id);
  } catch (err) {
    await AnnonceImage.deleteMany({ _id: idsIn(imageIds) });
    throw err;
  }
}

async function loadOwned(id: string, user: SessionUser) {
  if (!isId(id)) throw new ApiError(404, "Annonce introuvable");
  await db();
  const annonce = await Annonce.findById(id);
  if (!annonce) throw new ApiError(404, "Annonce introuvable");
  if (!canEdit(annonce, user.id)) throw new ApiError(403, "Tu ne peux modifier que tes propres annonces");
  return annonce;
}

export async function updateListing(
  id: string,
  user: SessionUser,
  patch: ListingPatch,
  photos?: { keep: string[]; added: File[] }
) {
  const annonce = await loadOwned(id, user);
  // Liste blanche : seuls ces champs peuvent changer (jamais owner, whatsapp, images directement…).
  const { titre, prix, categorie, etat, localisation, description, statut } = patch;
  Object.assign(
    annonce,
    Object.fromEntries(Object.entries({ titre, prix, categorie, etat, localisation, description, statut }).filter(([, v]) => v !== undefined))
  );

  let removed: mongoose.Types.ObjectId[] = [];
  if (photos) {
    const current = annonce.images.map(String);
    const keep = photos.keep.filter((k) => current.includes(k));
    const total = keep.length + photos.added.length;
    if (total < 1) throw new ApiError(400, "Garde au moins une photo");
    if (total > MAX_PHOTOS) throw new ApiError(400, `${MAX_PHOTOS} photos maximum`);
    const added = photos.added.length ? await storePhotos(photos.added, user.id) : [];
    await AnnonceImage.updateMany({ _id: idsIn(added) }, { annonce: annonce._id });
    removed = annonce.images.filter((i) => !keep.includes(String(i)));
    annonce.images = [...keep.map((k) => new mongoose.Types.ObjectId(k)), ...added];
  }
  await annonce.save();
  if (removed.length) await AnnonceImage.deleteMany({ _id: idsIn(removed) });
  return String(annonce._id);
}

export async function deleteListing(id: string, user: SessionUser) {
  const annonce = await loadOwned(id, user);
  await AnnonceImage.deleteMany({ annonce: annonce._id });
  await annonce.deleteOne();
}

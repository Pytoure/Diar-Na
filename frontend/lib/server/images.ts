import "server-only";
import sharp, { type Metadata } from "sharp";
import { ApiError } from "./http";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // par photo, avant recompression
const ACCEPTED = new Set(["jpeg", "png", "webp", "avif", "gif", "heif"]);

/**
 * Valide et recompresse une photo : le contenu réel est vérifié (pas seulement l'extension),
 * l'orientation est appliquée puis TOUTES les métadonnées sont supprimées (dont la position GPS).
 * Sortie : WebP 1280 px (page de l'annonce) + vignette 480 px (listes).
 */
export async function processPhoto(file: File) {
  if (!(file instanceof File) || file.size === 0) throw new ApiError(400, "Photo invalide");
  if (file.size > MAX_UPLOAD_BYTES) throw new ApiError(413, "Photo trop lourde (8 Mo maximum)");
  const input = Buffer.from(await file.arrayBuffer());

  let meta: Metadata;
  try {
    meta = await sharp(input, { limitInputPixels: 40_000_000 }).metadata();
  } catch {
    throw new ApiError(400, "Format de photo non reconnu");
  }
  if (!meta.format || !ACCEPTED.has(meta.format)) throw new ApiError(400, "Format de photo non pris en charge (JPEG, PNG, WebP)");

  const base = () => sharp(input, { limitInputPixels: 40_000_000, animated: false }).rotate();
  const fullOut = await base()
    .resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer({ resolveWithObject: true });
  const thumb = await base()
    .resize({ width: 480, height: 600, fit: "cover", position: "attention" })
    .webp({ quality: 72 })
    .toBuffer();

  return { full: fullOut.data, thumb, width: fullOut.info.width, height: fullOut.info.height, contentType: "image/webp" };
}

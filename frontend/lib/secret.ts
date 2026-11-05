import { createHmac } from "node:crypto";

/**
 * Clé de signature des sessions. AUTH_SECRET si défini ; sinon dérivée de MONGODB_URI
 * (secrète elle aussi, car elle contient le mot de passe de la base) : une seule variable
 * suffit pour déployer. Changer le mot de passe de la base déconnecte tout le monde.
 */
export function sessionSecret(): string | null {
  const explicit = process.env.AUTH_SECRET;
  if (explicit && explicit.length >= 32) return explicit;
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;
  return createHmac("sha256", "diar-na/session-key/v1").update(uri).digest("base64url");
}

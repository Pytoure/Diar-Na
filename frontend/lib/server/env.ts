import "server-only";
import { sessionSecret } from "../secret";

/** Variables d'environnement obligatoires, vérifiées au premier usage (pas au build). */
export function env() {
  const MONGODB_URI = process.env.MONGODB_URI;
  if (!MONGODB_URI) throw new Error("MONGODB_URI manquant : ajoute l'URL de connexion MongoDB Atlas dans les variables d'environnement.");
  const AUTH_SECRET = sessionSecret()!;
  return { MONGODB_URI, AUTH_SECRET, isProd: process.env.NODE_ENV === "production" };
}

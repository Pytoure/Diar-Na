import "server-only";
import mongoose from "mongoose";
import { env } from "./env";

// Interdit les opérateurs MongoDB ($gt, $ne…) dans les filtres construits à partir des requêtes.
mongoose.set("sanitizeFilter", true);
mongoose.set("strictQuery", true);

type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const g = globalThis as unknown as { __mongoose?: Cache };
const cache: Cache = g.__mongoose ?? (g.__mongoose = { conn: null, promise: null });

/** Connexion unique et réutilisée (indispensable en serverless et en dev avec rechargement à chaud). */
export async function db() {
  if (cache.conn) return cache.conn;
  if (!cache.promise) {
    cache.promise = mongoose
      .connect(env().MONGODB_URI, { maxPoolSize: 10, serverSelectionTimeoutMS: 8000, autoIndex: true })
      .catch((err) => {
        cache.promise = null; // on retentera à la prochaine requête
        throw err;
      });
  }
  cache.conn = await cache.promise;
  return cache.conn;
}

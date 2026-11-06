import mongoose from "mongoose";
import { superAdminPassword } from "@/lib/server/admin";
import { db } from "@/lib/server/db";

// Vérification de santé pour Render : le service n'est « en ligne » que si la base répond.
export async function GET() {
  try {
    await db();
    await mongoose.connection.db?.admin().ping();
    // « admin » indique seulement si ADMIN_PASSWORD est bien lu (jamais sa valeur).
    return Response.json({ status: "ok", db: "up", admin: superAdminPassword() ? "configured" : "missing" }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[health]", (err as Error).message);
    return Response.json({ status: "error", db: "down" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

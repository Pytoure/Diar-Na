import mongoose from "mongoose";
import { db } from "@/lib/server/db";

// Vérification de santé pour Render : le service n'est « en ligne » que si la base répond.
export async function GET() {
  try {
    await db();
    await mongoose.connection.db?.admin().ping();
    return Response.json({ status: "ok", db: "up" }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[health]", (err as Error).message);
    return Response.json({ status: "error", db: "down" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

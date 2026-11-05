import mongoose from "mongoose";
import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { ApiError, assertSameOrigin, handler, json, readJson } from "@/lib/server/http";
import { User } from "@/lib/server/models";
import { univEmailSchema } from "@/lib/validation";

// Anciens comptes : ajouter son email universitaire (format @univ-thies.sn exigé).
export const POST = handler(async (req: Request) => {
  assertSameOrigin(req);
  const user = await requireUser();
  if (user.email) throw new ApiError(400, "Ton email universitaire est déjà enregistré.");
  const { email } = z.object({ email: univEmailSchema }).parse(await readJson(req));
  await db();
  if (await User.exists({ email, _id: mongoose.trusted({ $ne: user.id }) })) throw new ApiError(409, "Cet email universitaire est déjà utilisé par un autre compte.");
  await User.updateOne({ _id: user.id }, { $set: { email } });
  return json({ email });
});

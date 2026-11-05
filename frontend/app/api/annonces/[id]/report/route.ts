import { z } from "zod";
import { requireVerified } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { ApiError, assertSameOrigin, handler, json, readJson } from "@/lib/server/http";
import { Annonce, REPORT_REASONS, Report } from "@/lib/server/models";
import { rateLimit } from "@/lib/server/rateLimit";

const AUTO_HIDE_AT = 3; // signalements distincts en attente → annonce masquée jusqu'à décision de l'admin

const schema = z.object({
  reason: z.enum(REPORT_REASONS.map((r) => r.value) as [string, ...string[]], { error: "Motif invalide" }),
  details: z.string().trim().max(500).optional().default(""),
});

export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req);
  const user = await requireVerified();
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) throw new ApiError(404, "Annonce introuvable");
  if (!rateLimit(`report:${user.id}`, 10, 24 * 60 * 60 * 1000).ok) throw new ApiError(429, "Trop de signalements aujourd'hui.");
  const { reason, details } = schema.parse(await readJson(req));

  await db();
  const annonce = await Annonce.findById(id).select("owner hidden");
  if (!annonce) throw new ApiError(404, "Annonce introuvable");
  if (String(annonce.owner) === user.id) throw new ApiError(400, "Tu ne peux pas signaler ta propre annonce.");
  if (await Report.exists({ annonce: id, reporter: user.id })) throw new ApiError(409, "Tu as déjà signalé cette annonce, merci !");

  await Report.create({ annonce: id, reporter: user.id, reason, details });
  const open = await Report.countDocuments({ annonce: id, status: "ouvert" });
  if (open >= AUTO_HIDE_AT && !annonce.hidden) {
    await Annonce.updateOne({ _id: id }, { $set: { hidden: true } });
    console.warn(`[moderation] annonce ${id} masquée automatiquement (${open} signalements)`);
  }
  return json({ ok: true }, 201);
});

export const dynamic = "force-dynamic";

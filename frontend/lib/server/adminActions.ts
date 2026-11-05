import "server-only";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { CAMPUS_LOCATIONS, CATEGORIES, CONDITIONS, STATUSES } from "../constants";
import { univEmailSchema } from "../validation";
import type { SessionUser } from "./auth";
import { isSuperAdmin, logAdmin } from "./admin";
import { db } from "./db";
import { ApiError } from "./http";
import { Annonce, AnnonceImage, Report, User } from "./models";

const values = <T extends { value: string }>(l: readonly T[]) => l.map((x) => x.value) as [string, ...string[]];
const nom = z.string().trim().min(2, "Nom : 2 caractères minimum").max(60);
const anyEmail = z.string().trim().toLowerCase().email("Email invalide").max(120);
const password = z.string().min(8, "Mot de passe : 8 caractères minimum").max(72).refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), "Mot de passe : au moins une lettre et un chiffre");
const localTel = z.string().transform((v, ctx) => {
  let d = v.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("221")) d = d.slice(3);
  if (!/^(7[05678]|3[03])\d{7}$/.test(d)) {
    ctx.addIssue({ code: "custom", message: "Numéro sénégalais invalide" });
    return z.NEVER;
  }
  return `221${d}`;
});

// Un étudiant : email @univ-thies.sn + téléphone obligatoires. Un admin : n'importe quel email.
export const createUserSchema = z.discriminatedUnion("role", [
  z.object({ role: z.literal("user"), nom, email: univEmailSchema, tel: localTel, password }),
  z.object({ role: z.literal("admin"), nom, email: anyEmail, tel: localTel.optional().or(z.literal("").transform(() => undefined)), password }),
]);

export const userActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("update"), nom: nom.optional(), email: anyEmail.optional(), tel: localTel.optional() }),
  z.object({ action: z.literal("role"), role: z.enum(["user", "admin"]) }),
  z.object({ action: z.literal("ban"), reason: z.string().trim().max(200).optional().default("") }),
  z.object({ action: z.literal("unban") }),
  z.object({ action: z.literal("password"), password }),
  z.object({ action: z.literal("logoutAll") }),
]);

export const listingActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("hide") }),
  z.object({ action: z.literal("unhide") }),
  z.object({ action: z.literal("status"), statut: z.enum(STATUSES) }),
  z.object({
    action: z.literal("update"),
    titre: z.string().trim().min(3).max(80).optional(),
    prix: z.coerce.number().int().min(0).max(10_000_000).optional(),
    categorie: z.enum(values(CATEGORIES)).optional(),
    etat: z.enum(values(CONDITIONS)).optional(),
    localisation: z.enum(values(CAMPUS_LOCATIONS)).optional(),
    description: z.string().trim().max(1000).optional(),
  }),
]);

export const reportActionSchema = z.object({ action: z.enum(["resolve", "dismiss"]), hideListing: z.boolean().optional().default(false) });

const isId = (id: string) => /^[a-f\d]{24}$/i.test(id);

export async function adminCreateUser(admin: SessionUser, input: z.infer<typeof createUserSchema>, ip: string) {
  await db();
  if (await User.exists({ email: input.email })) throw new ApiError(409, "Cet email a déjà un compte.");
  if (input.tel && (await User.exists({ tel: input.tel }))) throw new ApiError(409, "Ce numéro a déjà un compte.");
  const user = await User.create({ nom: input.nom, email: input.email, tel: input.tel, role: input.role, passwordHash: await bcrypt.hash(input.password, 12) });
  await logAdmin(admin, "Création d'utilisateur", "user", String(user._id), `${input.email} (${input.role})`, ip);
  return String(user._id);
}

async function loadUser(id: string) {
  if (!isId(id)) throw new ApiError(404, "Utilisateur introuvable");
  await db();
  const user = await User.findById(id);
  if (!user) throw new ApiError(404, "Utilisateur introuvable");
  return user;
}

export async function adminUserAction(admin: SessionUser, id: string, input: z.infer<typeof userActionSchema>, ip: string) {
  const user = await loadUser(id);
  const protectedAccount = isSuperAdmin(user.email);
  const self = String(user._id) === admin.id;
  if (protectedAccount && ["role", "ban", "password", "update"].includes(input.action) && !(input.action === "update" && self)) {
    throw new ApiError(403, "Le super-administrateur est protégé (géré par les variables d'environnement).");
  }
  switch (input.action) {
    case "update": {
      const set: Record<string, string> = {};
      if (input.nom) set.nom = input.nom;
      if (input.email && input.email !== user.email) {
        if (user.role !== "admin" && !univEmailSchema.safeParse(input.email).success) throw new ApiError(400, "Un étudiant doit avoir un email @univ-thies.sn");
        if (await User.exists({ email: input.email })) throw new ApiError(409, "Cet email est déjà utilisé.");
        set.email = input.email;
      }
      if (input.tel && input.tel !== user.tel) {
        if (await User.exists({ tel: input.tel })) throw new ApiError(409, "Ce numéro est déjà utilisé.");
        set.tel = input.tel;
      }
      await User.updateOne({ _id: id }, { $set: set });
      await logAdmin(admin, "Modification du profil", "user", id, Object.keys(set).join(", "), ip);
      break;
    }
    case "role":
      if (self && input.role !== "admin") throw new ApiError(400, "Tu ne peux pas retirer ton propre rôle d'admin.");
      await User.updateOne({ _id: id }, { $set: { role: input.role }, $inc: { tokenVersion: 1 } });
      await logAdmin(admin, input.role === "admin" ? "Promotion admin" : "Retrait du rôle admin", "user", id, user.email ?? "", ip);
      break;
    case "ban":
      if (self) throw new ApiError(400, "Tu ne peux pas suspendre ton propre compte.");
      await User.updateOne({ _id: id }, { $set: { status: "banned", banReason: input.reason }, $inc: { tokenVersion: 1 } });
      await Annonce.updateMany({ owner: id }, { $set: { hidden: true } });
      await logAdmin(admin, "Suspension", "user", id, input.reason, ip);
      break;
    case "unban":
      await User.updateOne({ _id: id }, { $set: { status: "active", banReason: "" } });
      await Annonce.updateMany({ owner: id }, { $set: { hidden: false } });
      await logAdmin(admin, "Réactivation", "user", id, "", ip);
      break;
    case "password":
      await User.updateOne({ _id: id }, { $set: { passwordHash: await bcrypt.hash(input.password, 12) }, $inc: { tokenVersion: 1 } });
      await logAdmin(admin, "Nouveau mot de passe", "user", id, "", ip);
      break;
    case "logoutAll":
      await User.updateOne({ _id: id }, { $inc: { tokenVersion: 1 } });
      await logAdmin(admin, "Déconnexion de tous les appareils", "user", id, "", ip);
      break;
  }
}

export async function adminDeleteUser(admin: SessionUser, id: string, ip: string) {
  const user = await loadUser(id);
  if (isSuperAdmin(user.email)) throw new ApiError(403, "Le super-administrateur ne peut pas être supprimé.");
  if (String(user._id) === admin.id) throw new ApiError(400, "Tu ne peux pas supprimer ton propre compte.");
  const listings = await Annonce.find({ owner: id }).select("_id").lean();
  const ids = listings.map((l) => l._id);
  await AnnonceImage.deleteMany({ owner: id });
  await Report.deleteMany({ $or: [{ reporter: id }, { annonce: { $in: ids } }] });
  await Annonce.deleteMany({ owner: id });
  await User.deleteOne({ _id: id });
  await logAdmin(admin, "Suppression de compte", "user", id, `${user.email ?? user.nom} · ${ids.length} annonce(s)`, ip);
}

export async function adminListingAction(admin: SessionUser, id: string, input: z.infer<typeof listingActionSchema>, ip: string) {
  if (!isId(id)) throw new ApiError(404, "Annonce introuvable");
  await db();
  const annonce = await Annonce.findById(id);
  if (!annonce) throw new ApiError(404, "Annonce introuvable");
  if (input.action === "hide" || input.action === "unhide") {
    annonce.hidden = input.action === "hide";
    await annonce.save();
    await logAdmin(admin, input.action === "hide" ? "Annonce masquée" : "Annonce réaffichée", "annonce", id, annonce.titre, ip);
  } else if (input.action === "status") {
    annonce.statut = input.statut;
    await annonce.save();
    await logAdmin(admin, `Statut → ${input.statut}`, "annonce", id, annonce.titre, ip);
  } else {
    const fields = Object.fromEntries(Object.entries(input).filter(([k]) => k !== "action"));
    Object.assign(annonce, Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined)));
    await annonce.save();
    await logAdmin(admin, "Annonce modifiée", "annonce", id, Object.keys(fields).join(", "), ip);
  }
}

export async function adminDeleteListing(admin: SessionUser, id: string, ip: string) {
  if (!isId(id)) throw new ApiError(404, "Annonce introuvable");
  await db();
  const annonce = await Annonce.findById(id).select("titre");
  if (!annonce) throw new ApiError(404, "Annonce introuvable");
  await AnnonceImage.deleteMany({ annonce: id });
  await Report.deleteMany({ annonce: id });
  await annonce.deleteOne();
  await logAdmin(admin, "Annonce supprimée", "annonce", id, annonce.titre, ip);
}

export async function adminReportAction(admin: SessionUser, id: string, input: z.infer<typeof reportActionSchema>, ip: string) {
  if (!isId(id)) throw new ApiError(404, "Signalement introuvable");
  await db();
  const report = await Report.findById(id);
  if (!report) throw new ApiError(404, "Signalement introuvable");
  report.status = input.action === "resolve" ? "traite" : "rejete";
  await report.save();
  if (input.hideListing) await Annonce.updateOne({ _id: report.annonce }, { $set: { hidden: true } });
  // Rejet : si plus aucun signalement ouvert, l'annonce masquée automatiquement réapparaît.
  if (input.action === "dismiss" && !(await Report.exists({ annonce: report.annonce, status: "ouvert" }))) {
    await Annonce.updateOne({ _id: report.annonce }, { $set: { hidden: false } });
  }
  await logAdmin(admin, input.action === "resolve" ? "Signalement traité" : "Signalement rejeté", "report", id, input.hideListing ? "annonce masquée" : "", ip);
}

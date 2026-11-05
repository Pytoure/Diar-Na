import "server-only";
import mongoose, { Schema, type Model, type Types } from "mongoose";
import { CAMPUS_LOCATIONS, CATEGORIES, CONDITIONS, STATUSES } from "../constants";

const values = (list: readonly { value: string }[]) => list.map((x) => x.value);

/** Texte de recherche : minuscules, sans accents (« Électronique » ≈ « electronique »). */
export const searchable = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// ---------------- Utilisateurs ----------------
const userSchema = new Schema(
  {
    nom: { type: String, required: true, trim: true, maxlength: 60 },
    tel: { type: String, default: undefined }, // format international sans « + » (facultatif pour le super-admin)
    passwordHash: { type: String, required: true, select: false },
    // Incrémenté pour invalider toutes les sessions (« se déconnecter partout »).
    tokenVersion: { type: Number, default: 0 },
    // Email universitaire @univ-thies.sn (unique) ; les admins peuvent avoir une autre adresse.
    email: { type: String, lowercase: true, trim: true, default: undefined },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    // Modération : un compte suspendu ne peut plus se connecter.
    status: { type: String, enum: ["active", "banned"], default: "active" },
    banReason: { type: String, default: "" },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);
userSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: "string" } } });
userSchema.index({ tel: 1 }, { unique: true, partialFilterExpression: { tel: { $type: "string" } }, name: "tel_unique_if_set" });
userSchema.index({ createdAt: -1 });

// ---------------- Photos (séparées des annonces : les listes restent légères) ----------------
const imageSchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    annonce: { type: Schema.Types.ObjectId, ref: "Annonce", default: null, index: true },
    full: { type: Buffer, required: true },
    thumb: { type: Buffer, required: true },
    contentType: { type: String, default: "image/webp" },
    width: Number,
    height: Number,
  },
  { timestamps: true }
);

// ---------------- Annonces ----------------
const annonceSchema = new Schema(
  {
    titre: { type: String, required: true, trim: true, maxlength: 80 },
    prix: { type: Number, required: true, min: 0, max: 10_000_000 },
    categorie: { type: String, enum: values(CATEGORIES), required: true },
    etat: { type: String, enum: values(CONDITIONS), required: true },
    localisation: { type: String, enum: values(CAMPUS_LOCATIONS), required: true },
    description: { type: String, default: "", maxlength: 1000 },
    images: { type: [Schema.Types.ObjectId], ref: "AnnonceImage", validate: (v: unknown[]) => v.length >= 1 && v.length <= 4 },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    // Copies au moment de la publication (affichage rapide, sans jointure).
    vendeurNom: { type: String, required: true },
    whatsapp: { type: String, required: true },
    statut: { type: String, enum: STATUSES, default: "disponible" },
    soldAt: { type: Date, default: null },
    // Statistiques (tableau de bord admin) et modération.
    views: { type: Number, default: 0 },
    contacts: { type: Number, default: 0 },
    hidden: { type: Boolean, default: false },
    search: { type: String, select: false },
  },
  { timestamps: true }
);

annonceSchema.pre("save", function () {
  this.search = searchable(`${this.titre} ${this.description}`);
  if (this.isModified("statut")) this.soldAt = this.statut === "vendu" ? this.soldAt ?? new Date() : null;
});
annonceSchema.index({ statut: 1, createdAt: -1, _id: -1 });
annonceSchema.index({ categorie: 1, statut: 1, createdAt: -1 });
annonceSchema.index({ owner: 1, createdAt: -1 });

// ---------------- Signalements ----------------
export const REPORT_REASONS = [
  { value: "arnaque", label: "Arnaque ou fraude" },
  { value: "interdit", label: "Article interdit" },
  { value: "inapproprie", label: "Contenu inapproprié" },
  { value: "doublon", label: "Doublon ou spam" },
  { value: "autre", label: "Autre" },
] as const;
const reportSchema = new Schema(
  {
    annonce: { type: Schema.Types.ObjectId, ref: "Annonce", required: true, index: true },
    reporter: { type: Schema.Types.ObjectId, ref: "User", required: true },
    reason: { type: String, enum: REPORT_REASONS.map((r) => r.value), required: true },
    details: { type: String, default: "", maxlength: 500 },
    status: { type: String, enum: ["ouvert", "traite", "rejete"], default: "ouvert", index: true },
  },
  { timestamps: true }
);
reportSchema.index({ annonce: 1, reporter: 1 }, { unique: true });

// ---------------- Journal des actions admin ----------------
const adminLogSchema = new Schema(
  {
    action: { type: String, required: true },
    actor: { type: String, default: "" },
    targetType: { type: String, default: "" },
    targetId: { type: String, default: "" },
    details: { type: String, default: "" },
    ip: { type: String, default: "" },
  },
  { timestamps: true }
);
adminLogSchema.index({ createdAt: -1 });

// Types explicites (plus lisibles et bien plus légers pour TypeScript que l'inférence de Mongoose).
export interface UserDoc {
  _id: Types.ObjectId;
  nom: string;
  tel?: string;
  passwordHash: string;
  tokenVersion: number;
  email?: string;
  role: "user" | "admin";
  status: "active" | "banned";
  banReason: string;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AnnonceImageDoc {
  _id: Types.ObjectId;
  owner: Types.ObjectId;
  annonce: Types.ObjectId | null;
  full: Buffer;
  thumb: Buffer;
  contentType: string;
  width?: number;
  height?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface AnnonceDoc {
  _id: Types.ObjectId;
  titre: string;
  prix: number;
  categorie: string;
  etat: string;
  localisation: string;
  description: string;
  images: Types.ObjectId[];
  owner: Types.ObjectId;
  vendeurNom: string;
  whatsapp: string;
  statut: string;
  soldAt: Date | null;
  views: number;
  contacts: number;
  hidden: boolean;
  search?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReportDoc {
  _id: Types.ObjectId;
  annonce: Types.ObjectId;
  reporter: Types.ObjectId;
  reason: string;
  details: string;
  status: "ouvert" | "traite" | "rejete";
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminLogDoc {
  _id: Types.ObjectId;
  action: string;
  actor: string;
  targetType: string;
  targetId: string;
  details: string;
  ip: string;
  createdAt: Date;
}

export const User: Model<UserDoc> = (mongoose.models.User as Model<UserDoc>) || mongoose.model<UserDoc>("User", userSchema);
export const Annonce: Model<AnnonceDoc> = (mongoose.models.Annonce as Model<AnnonceDoc>) || mongoose.model<AnnonceDoc>("Annonce", annonceSchema);
export const AnnonceImage: Model<AnnonceImageDoc> =
  (mongoose.models.AnnonceImage as Model<AnnonceImageDoc>) || mongoose.model<AnnonceImageDoc>("AnnonceImage", imageSchema);
export const Report: Model<ReportDoc> = (mongoose.models.Report as Model<ReportDoc>) || mongoose.model<ReportDoc>("Report", reportSchema);
export const AdminLog: Model<AdminLogDoc> = (mongoose.models.AdminLog as Model<AdminLogDoc>) || mongoose.model<AdminLogDoc>("AdminLog", adminLogSchema);

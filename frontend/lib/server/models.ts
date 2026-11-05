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
    tel: { type: String, required: true, unique: true }, // format international sans « + »
    passwordHash: { type: String, required: true, select: false },
    // Incrémenté pour invalider toutes les sessions (« se déconnecter partout »).
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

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
    search: { type: String, select: false },
  },
  { timestamps: true }
);

annonceSchema.pre("save", function () {
  this.search = searchable(`${this.titre} ${this.description}`);
});
annonceSchema.index({ statut: 1, createdAt: -1, _id: -1 });
annonceSchema.index({ categorie: 1, statut: 1, createdAt: -1 });
annonceSchema.index({ owner: 1, createdAt: -1 });

// Types explicites (plus lisibles et bien plus légers pour TypeScript que l'inférence de Mongoose).
export interface UserDoc {
  _id: Types.ObjectId;
  nom: string;
  tel: string;
  passwordHash: string;
  tokenVersion: number;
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
  search?: string;
  createdAt: Date;
  updatedAt: Date;
}

export const User: Model<UserDoc> = (mongoose.models.User as Model<UserDoc>) || mongoose.model<UserDoc>("User", userSchema);
export const Annonce: Model<AnnonceDoc> = (mongoose.models.Annonce as Model<AnnonceDoc>) || mongoose.model<AnnonceDoc>("Annonce", annonceSchema);
export const AnnonceImage: Model<AnnonceImageDoc> =
  (mongoose.models.AnnonceImage as Model<AnnonceImageDoc>) || mongoose.model<AnnonceImageDoc>("AnnonceImage", imageSchema);

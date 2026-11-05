// Schémas de validation : toute donnée reçue du navigateur passe par ici avant d'atteindre la base.
import { z } from "zod";
import { CAMPUS_LOCATIONS, CATEGORIES, CONDITIONS, STATUSES } from "./constants";
import { normalizePhone } from "./phone";

const values = <T extends { value: string }>(list: readonly T[]) => list.map((x) => x.value) as [T["value"], ...T["value"][]];

// Texte « propre » : espaces superflus retirés, caractères de contrôle interdits.
const cleanText = (min: number, max: number, field: string) =>
  z
    .string({ error: `${field} requis` })
    .transform((s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/[ \t]+/g, " ").trim())
    .pipe(z.string().min(min, `${field} : ${min} caractères minimum`).max(max, `${field} : ${max} caractères maximum`));

export const phoneSchema = z
  .string({ error: "Numéro requis" })
  .transform((v, ctx) => {
    const n = normalizePhone(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Numéro invalide (ex. 77 123 45 67)" });
      return z.NEVER;
    }
    return n;
  });

// bcrypt ne prend en compte que les 72 premiers octets : on borne la taille.
const passwordSchema = z
  .string({ error: "Mot de passe requis" })
  .min(8, "Mot de passe : 8 caractères minimum")
  .max(72, "Mot de passe : 72 caractères maximum")
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), "Mot de passe : au moins une lettre et un chiffre");

// ---------------- Université Iba Der Thiam de Thiès ----------------
export const UNIV_DOMAIN = "univ-thies.sn";
// Adresse exacte @univ-thies.sn : pas de sous-domaine, pas de domaine « qui ressemble ».
const UNIV_EMAIL = /^[a-z0-9](?:[a-z0-9._+-]{0,62}[a-z0-9])?@univ-thies\.sn$/;

export const univEmailSchema = z
  .string({ error: "Email universitaire requis" })
  .transform((s) => s.trim().toLowerCase())
  .pipe(
    z
      .string()
      .min(1, "Email universitaire requis")
      .max(120, "Email trop long")
      .refine((e) => UNIV_EMAIL.test(e) && !e.includes(".."), `Utilise ton email universitaire (…@${UNIV_DOMAIN})`)
  );

/**
 * Numéro sénégalais saisi après l'indicatif +221 affiché d'office : 9 chiffres (7X… ou 33…).
 * Si l'étudiant colle quand même « +221 », « 00221 » ou « 221 » devant, on le retire.
 */
export function senegalLocalDigits(input: unknown): string | null {
  if (typeof input !== "string" || input.length > 25) return null;
  let d = input.replace(/\D/g, "");
  if (d.length === 14 && d.startsWith("00221")) d = d.slice(5);
  else if (d.length === 12 && d.startsWith("221")) d = d.slice(3);
  return /^(7[05678]|3[03])\d{7}$/.test(d) ? d : null;
}

export const senegalPhoneSchema = z.string({ error: "Numéro requis" }).transform((v, ctx) => {
  const local = senegalLocalDigits(v);
  if (!local) {
    ctx.addIssue({ code: "custom", message: "Numéro sénégalais invalide (ex. 77 123 45 67)" });
    return z.NEVER;
  }
  return `221${local}`;
});

export const registerSchema = z.object({
  nom: cleanText(2, 60, "Nom"),
  email: univEmailSchema,
  tel: senegalPhoneSchema,
  password: passwordSchema,
});

/** Connexion avec l'email universitaire OU le numéro de téléphone. */
export const loginSchema = z.object({
  identifiant: z
    .string({ error: "Email ou numéro requis" })
    .trim()
    .min(1, "Email ou numéro requis")
    .max(120)
    .transform((v, ctx) => {
      if (v.includes("@")) return { email: v.toLowerCase() };
      const tel = normalizePhone(v);
      if (!tel) {
        ctx.addIssue({ code: "custom", message: "Email ou numéro invalide" });
        return z.NEVER;
      }
      return { tel };
    }),
  password: z.string({ error: "Mot de passe requis" }).min(1, "Mot de passe requis").max(200),
});



const price = z.coerce
  .number({ error: "Prix invalide" })
  .int("Prix : nombre entier")
  .min(0, "Le prix ne peut pas être négatif")
  .max(10_000_000, "Prix trop élevé");

const description = z
  .string()
  .transform((s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim())
  .pipe(z.string().max(1000, "Description : 1000 caractères maximum"));

export const listingSchema = z.object({
  titre: cleanText(3, 80, "Titre"),
  prix: price,
  categorie: z.enum(values(CATEGORIES), { error: "Catégorie invalide" }),
  etat: z.enum(values(CONDITIONS), { error: "État invalide" }),
  localisation: z.enum(values(CAMPUS_LOCATIONS), { error: "Lieu invalide" }),
  description: z.string().optional().default("").pipe(description),
});

// Modification partielle : un champ absent reste inchangé (aucune valeur par défaut ici,
// sinon « marquer vendu » effacerait la description).
export const listingPatchSchema = listingSchema
  .omit({ description: true })
  .partial()
  .extend({
    description: description.optional(),
    statut: z.enum(STATUSES, { error: "Statut invalide" }).optional(),
  });

export const listQuerySchema = z.object({
  q: z.string().trim().max(60).optional().catch(undefined),
  categorie: z.enum(values(CATEGORIES)).optional().catch(undefined),
  localisation: z.enum(values(CAMPUS_LOCATIONS)).optional().catch(undefined),
  cursor: z.string().regex(/^\d{13}_[a-f\d]{24}$/).optional().catch(undefined),
  limit: z.coerce.number().int().min(1).max(48).optional().catch(undefined),
});

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Identifiant invalide");

/** Premier message d'erreur lisible d'une validation zod. */
export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Données invalides";
}

export type ListingInput = z.infer<typeof listingSchema>;
export type ListingPatch = z.infer<typeof listingPatchSchema>;

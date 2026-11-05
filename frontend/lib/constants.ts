// Référentiels partagés par le serveur et l'interface.

export const APP_NAME = "Diar na";
export const APP_TAGLINE = "Le marché des étudiants";
export const CURRENCY = "FCFA";
export const SUPPORT_PHONE = "221763196418";

export const CAMPUS_LOCATIONS = [
  { value: "hotel-du-rail", label: "Campus Hôtel du Rail" },
  { value: "vdn", label: "Site VDN" },
  { value: "hors-campus", label: "Hors campus" },
] as const;

export const CATEGORIES = [
  { value: "livres", label: "Livres & cours", emoji: "📚" },
  { value: "electronique", label: "Téléphones & PC", emoji: "💻" },
  { value: "chambre", label: "Chambre & mobilier", emoji: "🛏️" },
  { value: "mode", label: "Mode", emoji: "👟" },
  { value: "cuisine", label: "Cuisine", emoji: "🍳" },
  { value: "sport", label: "Sport & loisirs", emoji: "⚽" },
  { value: "services", label: "Services & cours", emoji: "🤝" },
  { value: "autre", label: "Autre", emoji: "✨" },
] as const;

export const CONDITIONS = [
  { value: "neuf", label: "Neuf" },
  { value: "tres-bon", label: "Très bon état" },
  { value: "bon", label: "Bon état" },
  { value: "use", label: "Usé" },
] as const;

export const STATUSES = ["disponible", "reserve", "vendu"] as const;

export type Campus = (typeof CAMPUS_LOCATIONS)[number]["value"];
export type Category = (typeof CATEGORIES)[number]["value"];
export type Condition = (typeof CONDITIONS)[number]["value"];
export type Status = (typeof STATUSES)[number];

export const MAX_PHOTOS = 4;
export const PAGE_SIZE = 24;

const labelOf = <T extends { value: string; label: string }>(list: readonly T[], value?: string | null) =>
  list.find((x) => x.value === value)?.label ?? "";

export const campusLabel = (v?: string | null) => labelOf(CAMPUS_LOCATIONS, v);
export const categoryLabel = (v?: string | null) => labelOf(CATEGORIES, v);
export const conditionLabel = (v?: string | null) => labelOf(CONDITIONS, v);

/** 15000 → « 15 000 FCFA » ; 0 → « Gratuit ». */
export function formatPrice(prix: number): string {
  if (!prix) return "Gratuit";
  return `${new Intl.NumberFormat("fr-FR").format(prix).replace(/ | /g, " ")} ${CURRENCY}`;
}

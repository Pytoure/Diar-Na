// Formats d'affichage du tableau de bord.
const nf = new Intl.NumberFormat("fr-FR");
const clean = (s: string) => s.replace(/ | /g, " ");

export const fmtInt = (n: number) => clean(nf.format(Math.round(n)));
export const fmtFcfa = (n: number) => `${fmtInt(n)} FCFA`;
export const fmtPct = (r: number) => `${clean(new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(r * 100))} %`;
/** Montants compacts : 1,2 M FCFA. */
export const fmtCompactFcfa = (n: number) => `${clean(new Intl.NumberFormat("fr-FR", { notation: "compact", maximumFractionDigits: 1 }).format(n))} FCFA`;
/** Variation par rapport à la période précédente (null si pas de base de comparaison). */
export const delta = (current: number, previous: number) => (previous > 0 ? (current - previous) / previous : current > 0 ? null : 0);
export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
export const fmtDateTime = (iso: string) => new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

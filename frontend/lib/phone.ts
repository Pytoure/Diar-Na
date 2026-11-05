/**
 * Normalise un numéro de téléphone au format international sans « + » (celui de wa.me).
 *  - Numéro sénégalais local à 9 chiffres (70, 75, 76, 77, 78, 33…) → préfixe 221.
 *  - Numéro international (+XXX… ou 00XXX…) de 8 à 15 chiffres → conservé.
 * Renvoie null si le numéro n'est pas valide.
 */
export function normalizePhone(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const raw = input.trim();
  if (!raw || raw.length > 25 || !/^[+\d\s().-]+$/.test(raw)) return null;
  let digits = raw.replace(/\D/g, "");
  const international = raw.startsWith("+") || digits.startsWith("00");
  if (digits.startsWith("00")) digits = digits.slice(2);

  if (!international) {
    if (/^(7[05678]|3[03])\d{7}$/.test(digits)) return `221${digits}`;
    if (/^221(7[05678]|3[03])\d{7}$/.test(digits)) return digits;
    return null;
  }
  if (digits.startsWith("221")) return /^221(7[05678]|3[03])\d{7}$/.test(digits) ? digits : null;
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

/** 221771234567 → « +221 77 123 45 67 » (affichage). */
export function formatPhone(digits: string): string {
  const m = /^221(\d{2})(\d{3})(\d{2})(\d{2})$/.exec(digits);
  return m ? `+221 ${m[1]} ${m[2]} ${m[3]} ${m[4]}` : `+${digits}`;
}

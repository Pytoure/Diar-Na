import "server-only";

/**
 * Octets d'un champ binaire lu en base. Avec `.lean()`, MongoDB renvoie un objet `Binary`
 * (BSON) et non un Buffer Node : il faut en extraire les octets explicitement.
 */
export function toBytes(value: unknown): Uint8Array | null {
  if (!value) return null;
  if (value instanceof Uint8Array) return value; // Buffer compris
  const v = value as { buffer?: unknown; position?: number; length?: unknown };
  if (v.buffer instanceof Uint8Array) {
    return typeof v.position === "number" ? v.buffer.subarray(0, v.position) : v.buffer;
  }
  return null;
}

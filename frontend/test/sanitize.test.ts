// Les filtres construits par l'application doivent survivre à la protection anti-injection de Mongoose
// (sanitizeFilter), alors qu'un opérateur venu d'une requête doit être neutralisé.
import { describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";

vi.mock("@/lib/server/db", () => ({ db: async () => {} }));
const require = createRequire(import.meta.url);
const sanitizeFilter = require("mongoose/lib/helpers/query/sanitizeFilter");
const { buildListFilter, idsIn } = await import("@/lib/server/listings");

const hasNeutralized = (f: unknown): boolean =>
  JSON.stringify(f).includes('"$eq":{"$');

describe("filtres et sanitizeFilter (vrai Mongoose)", () => {
  it("liste, recherche, curseur : les opérateurs de l'application restent actifs", () => {
    const f = sanitizeFilter(buildListFilter({ q: "vélo bleu", categorie: "sport", localisation: "vdn", cursor: `${Date.now()}_65f1a2b3c4d5e6f7a8b9c0d1` }));
    expect(hasNeutralized(f)).toBe(false);
    expect(JSON.parse(JSON.stringify(f.statut))).toEqual({ $in: ["disponible", "reserve"] });
    expect(f.$and).toHaveLength(2);
    expect(f.$or[0].createdAt.$lt).toBeInstanceOf(Date);
  });
  it("listes d'identifiants (photos, favoris)", () => {
    const f = sanitizeFilter({ _id: idsIn(["65f1a2b3c4d5e6f7a8b9c0d1"]) });
    expect(JSON.parse(JSON.stringify(f))).toEqual({ _id: { $in: ["65f1a2b3c4d5e6f7a8b9c0d1"] } });
    expect(f._id.$in[0].constructor.name).toBe("ObjectId");
  });
  it("un opérateur injecté par une requête est neutralisé", () => {
    expect(sanitizeFilter({ tel: { $ne: null } })).toEqual({ tel: { $eq: { $ne: null } } });
  });
});

describe("photos lues en base (vrai BSON)", async () => {
  const { Binary } = require("bson");
  const { toBytes } = await import("@/lib/server/bytes");
  it("un Binary MongoDB (résultat de .lean()) donne bien ses octets", () => {
    const bytes = toBytes(new Binary(Buffer.from([0x52, 0x49, 0x46, 0x46, 1, 2])));
    expect(bytes && Array.from(bytes)).toEqual([0x52, 0x49, 0x46, 0x46, 1, 2]);
  });
  it("un Buffer reste tel quel ; rien → null", () => {
    expect(toBytes(Buffer.from([9]))?.length).toBe(1);
    expect(toBytes(undefined)).toBeNull();
    expect(toBytes({})).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { formatPrice } from "@/lib/constants";
import { formatPhone, normalizePhone } from "@/lib/phone";
import { safeNext } from "@/lib/redirect";
import { timeAgo } from "@/lib/time";
import { listingPatchSchema, listingSchema, listQuerySchema, loginSchema, registerSchema, senegalLocalDigits, univEmailSchema } from "@/lib/validation";
import { rateLimit, resetRateLimits } from "@/lib/server/rateLimit";
import { signSession, verifySession } from "@/lib/server/session";
import { ApiError, assertSameOrigin, handler, readJson } from "@/lib/server/http";
import { processPhoto } from "@/lib/server/images";

describe("téléphone", () => {
  it("normalise les numéros sénégalais", () => {
    expect(normalizePhone("77 123 45 67")).toBe("221771234567");
    expect(normalizePhone("+221 76 123 45 67")).toBe("221761234567");
    expect(normalizePhone("00221781234567")).toBe("221781234567");
    expect(normalizePhone("221 70 123 45 67")).toBe("221701234567");
  });
  it("accepte un numéro international complet", () => {
    expect(normalizePhone("+33 6 12 34 56 78")).toBe("33612345678");
  });
  it("refuse les numéros invalides et les objets (injection)", () => {
    for (const bad of ["12345", "79 123 45 67", "+221 99 123 45 67", "abc", "", { $ne: null }, ["771234567"]]) expect(normalizePhone(bad)).toBeNull();
  });
  it("affiche joliment", () => expect(formatPhone("221771234567")).toBe("+221 77 123 45 67"));
});

describe("validation", () => {
  it("inscription : mot de passe robuste exigé", () => {
    const base = { nom: "Awa", email: "awa.diop@univ-thies.sn", tel: "771234567" };
    expect(registerSchema.safeParse({ ...base, password: "abc" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, password: "motdepasse" }).success).toBe(false);
    const ok = registerSchema.parse({ ...base, nom: "  Awa   Diop ", tel: "77 123 45 67", password: "campus2026" });
    expect(ok).toEqual({ nom: "Awa Diop", email: "awa.diop@univ-thies.sn", tel: "221771234567", password: "campus2026" });
  });
  it("connexion : un objet à la place de l'identifiant est refusé (pas d'injection NoSQL)", () => {
    expect(loginSchema.safeParse({ identifiant: { $gt: "" }, password: "x" }).success).toBe(false);
    expect(loginSchema.parse({ identifiant: " Awa.Diop@UNIV-THIES.SN ", password: "x" }).identifiant).toEqual({ email: "awa.diop@univ-thies.sn" });
    expect(loginSchema.parse({ identifiant: "77 123 45 67", password: "x" }).identifiant).toEqual({ tel: "221771234567" });
  });
  it("annonce : champs bornés et listes fermées", () => {
    const base = { titre: "Calculatrice Casio", prix: "5000", categorie: "livres", etat: "bon", localisation: "vdn" };
    expect(listingSchema.parse(base).prix).toBe(5000);
    expect(listingSchema.safeParse({ ...base, prix: "-10" }).success).toBe(false);
    expect(listingSchema.safeParse({ ...base, prix: "12.5" }).success).toBe(false);
    expect(listingSchema.safeParse({ ...base, categorie: "armes" }).success).toBe(false);
    expect(listingSchema.safeParse({ ...base, titre: "x".repeat(81) }).success).toBe(false);
    expect(listingSchema.parse({ ...base, description: "a\u0000b" }).description).toBe("ab");
  });
  it("modification : les champs sensibles sont ignorés", () => {
    const patch = listingPatchSchema.parse({ statut: "vendu", owner: "x", whatsapp: "221700000000", images: [] });
    expect(patch).toEqual({ statut: "vendu" });
  });
  it("paramètres de liste invalides ignorés", () => {
    expect(listQuerySchema.parse({ categorie: "nope", cursor: "{$gt}", limit: "9999", q: "  livre " })).toEqual({ q: "livre" });
  });
});

describe("Université Iba Der Thiam", () => {
  it("seul le format exact @univ-thies.sn est accepté", () => {
    for (const ok of ["awa.diop@univ-thies.sn", "AWA.DIOP@Univ-Thies.SN", "a.b-c_1@univ-thies.sn", "moussa+l1@univ-thies.sn"]) {
      expect(univEmailSchema.safeParse(ok).success, ok).toBe(true);
    }
    for (const bad of [
      "awa@gmail.com", "awa@univ-thies.com", "awa@etu.univ-thies.sn", "awa@univ-thies.sn.evil.com", "awa@evil-univ-thies.sn",
      "awa@univthies.sn", "@univ-thies.sn", "a..b@univ-thies.sn", ".awa@univ-thies.sn", "awa univ-thies.sn", "awa@univ-thies.sn ", "",
    ]) {
      expect(univEmailSchema.safeParse(bad.trimEnd() === bad ? bad : `${bad}x`).success, bad).toBe(false);
    }
  });
  it("+221 pré-rempli : l'indicatif saisi en double est retiré, sinon 9 chiffres sénégalais", () => {
    expect(senegalLocalDigits("77 123 45 67")).toBe("771234567");
    expect(senegalLocalDigits("+221 77 123 45 67")).toBe("771234567");
    expect(senegalLocalDigits("00221771234567")).toBe("771234567");
    expect(senegalLocalDigits("221771234567")).toBe("771234567");
    for (const bad of ["+33 6 12 34 56 78", "12345", "791234567", "2217712345", { $ne: 1 }]) expect(senegalLocalDigits(bad)).toBeNull();
  });
});

describe("divers", () => {
  it("prix", () => {
    expect(formatPrice(15000)).toBe("15 000 FCFA");
    expect(formatPrice(0)).toBe("Gratuit");
  });
  it("redirection après connexion : jamais vers un autre site", () => {
    expect(safeNext("/mes-annonces")).toBe("/mes-annonces");
    expect(safeNext("/produit/abc?x=1")).toBe("/produit/abc?x=1");
    for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", null]) expect(safeNext(bad)).toBe("/");
  });
  it("temps relatif", () => {
    const now = Date.parse("2026-11-05T12:00:00Z");
    expect(timeAgo("2026-11-05T11:59:30Z", now)).toBe("à l'instant");
    expect(timeAgo("2026-11-05T09:00:00Z", now)).toBe("il y a 3 h");
  });
});

describe("limitation de débit", () => {
  it("bloque au-delà de la limite puis indique quand réessayer", () => {
    resetRateLimits();
    for (let i = 0; i < 5; i++) expect(rateLimit("k", 5, 60_000).ok).toBe(true);
    const r = rateLimit("k", 5, 60_000);
    expect(r.ok).toBe(false);
    expect(r.retryAfter).toBeGreaterThan(0);
    expect(rateLimit("autre", 5, 60_000).ok).toBe(true);
  });
});

describe("sessions", () => {
  const id = "65f1a2b3c4d5e6f7a8b9c0d1";
  it("jeton valide → utilisateur", async () => {
    expect(await verifySession(await signSession(id, 3))).toEqual({ userId: id, tokenVersion: 3 });
  });
  it("jeton modifié, absent ou d'un autre secret → refusé", async () => {
    const token = await signSession(id, 0);
    const [h, p, s] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ sub: "000000000000000000000000", tv: 0, exp: 9999999999 })).toString("base64url");
    expect(await verifySession(`${h}.${forged}.${s}`)).toBeNull();
    expect(await verifySession(`${h}.${p}.${s.slice(0, -2)}xx`)).toBeNull();
    expect(await verifySession(undefined)).toBeNull();
    expect(await verifySession("n'importe quoi")).toBeNull();
    const alg = Buffer.from(JSON.stringify({ alg: "none" })).toString("base64url");
    expect(await verifySession(`${alg}.${p}.`)).toBeNull();
  });
});

describe("protections HTTP", () => {
  const req = (headers: Record<string, string>) => new Request("https://diar-na.onrender.com/api/x", { method: "POST", headers });
  it("CSRF : une requête venant d'un autre site est refusée", () => {
    expect(() => assertSameOrigin(req({ origin: "https://diar-na.onrender.com", host: "diar-na.onrender.com" }))).not.toThrow();
    expect(() => assertSameOrigin(req({ origin: "https://evil.com", host: "diar-na.onrender.com" }))).toThrow(ApiError);
    expect(() => assertSameOrigin(req({ origin: "null", host: "diar-na.onrender.com" }))).toThrow(ApiError);
  });
  it("corps JSON géant refusé", async () => {
    await expect(readJson(new Request("http://x", { method: "POST", body: "x".repeat(30_000) }))).rejects.toMatchObject({ status: 413 });
  });
  it("erreurs : message générique en 500, jamais de détail interne", async () => {
    const res = await handler(async () => {
      throw new Error("secret interne : mongodb://user:pass@");
    })();
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("mongodb");
  });
});

describe("photos", () => {
  const file = (buf: Buffer, name = "p.jpg", type = "image/jpeg") => new File([new Uint8Array(buf)], name, { type });
  it("recompresse en WebP et supprime TOUTES les métadonnées (GPS compris)", async () => {
    const jpeg = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "#3a7" } })
      .withExif({ IFD0: { Make: "Phone", Copyright: "secret" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "14/1 47/1 0/1" } })
      .jpeg()
      .toBuffer();
    expect((await sharp(jpeg).metadata()).exif).toBeDefined();
    const out = await processPhoto(file(jpeg));
    const meta = await sharp(out.full).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();
    expect(Math.max(meta.width!, meta.height!)).toBeLessThanOrEqual(1280);
    expect((await sharp(out.thumb).metadata()).width).toBe(480);
  });
  it("refuse un faux fichier image (contenu vérifié, pas l'extension)", async () => {
    await expect(processPhoto(file(Buffer.from("<script>alert(1)</script>"), "x.jpg"))).rejects.toMatchObject({ status: 400 });
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>alert(1)</script></svg>');
    await expect(processPhoto(file(svg, "x.svg", "image/svg+xml"))).rejects.toMatchObject({ status: 400 });
  });
  it("refuse une photo trop lourde", async () => {
    await expect(processPhoto(file(Buffer.alloc(9 * 1024 * 1024), "big.jpg"))).rejects.toMatchObject({ status: 413 });
  });
});

describe("clé des sessions", async () => {
  const { sessionSecret } = await import("@/lib/secret");
  it("AUTH_SECRET prioritaire, sinon dérivée (stable et différente de l'URI)", () => {
    const save = { ...process.env };
    process.env.AUTH_SECRET = "x".repeat(40);
    expect(sessionSecret()).toBe("x".repeat(40));
    delete process.env.AUTH_SECRET;
    process.env.MONGODB_URI = "mongodb+srv://u:motdepasse@c.mongodb.net/diarna";
    const k = sessionSecret()!;
    expect(k).toHaveLength(43);
    expect(k).toBe(sessionSecret());
    expect(k).not.toContain("motdepasse");
    process.env.MONGODB_URI = "mongodb+srv://u:autre@c.mongodb.net/diarna";
    expect(sessionSecret()).not.toBe(k);
    Object.assign(process.env, save);
  });
});

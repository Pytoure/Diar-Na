/* eslint-disable @typescript-eslint/no-explicit-any -- base factice minimale pour les tests */
// Routes de l'API avec une base factice en mémoire : on vérifie les droits et les protections.
import { beforeEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcryptjs";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined),
    set: (k: string, v: string, o?: { maxAge?: number }) => (o?.maxAge === 0 ? jar.delete(k) : jar.set(k, v)),
  }),
}));
vi.mock("@/lib/server/db", () => ({ db: async () => {} }));
vi.mock("@/lib/server/images", () => ({
  processPhoto: async (f: File) => {
    if (f.name.endsWith(".txt")) throw Object.assign(new (await import("@/lib/server/http")).ApiError(400, "Format de photo non reconnu"));
    return { full: Buffer.from("f"), thumb: Buffer.from("t"), width: 10, height: 10, contentType: "image/webp" };
  },
}));

// --- Base factice ---
const oid = () => [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, "0")).join("");
type U = { _id: string; nom: string; tel: string; passwordHash: string; tokenVersion: number };
const users: U[] = [];
const annonces: Record<string, any>[] = [];
const q = <T>(v: T) => ({ select: () => q(v), lean: async () => v, then: (r: (x: T) => unknown) => Promise.resolve(v).then(r) });
const doc = (a: Record<string, any>) => ({
  ...a,
  save: async function (this: Record<string, any>) { Object.assign(a, this); },
  deleteOne: async () => annonces.splice(annonces.indexOf(a), 1),
});
vi.mock("@/lib/server/models", () => ({
  searchable: (s: string) => s,
  User: {
    exists: async ({ tel }: { tel: string }) => users.some((u) => u.tel === tel),
    create: async (d: Omit<U, "_id" | "tokenVersion">) => { const u = { _id: oid(), tokenVersion: 0, ...d }; users.push(u); return u; },
    findOne: ({ tel }: { tel: string }) => q(users.find((u) => u.tel === tel) ?? null),
    findById: (id: string) => q(users.find((u) => u._id === id) ?? null),
    updateOne: async ({ _id }: { _id: string }) => { const u = users.find((x) => x._id === _id); if (u) u.tokenVersion++; },
  },
  Annonce: {
    create: async (d: Record<string, any>) => { const a = { _id: oid(), createdAt: new Date(), ...d }; annonces.push(a); return a; },
    findById: (id: string) => { const a = annonces.find((x) => String(x._id) === id); return { ...q(a ? doc(a) : null), then: (r: (x: unknown) => unknown) => Promise.resolve(a ? doc(a) : null).then(r) }; },
  },
  AnnonceImage: {
    insertMany: async (list: unknown[]) => list.map(() => ({ _id: oid() })),
    updateMany: async () => {},
    deleteMany: async () => {},
  },
}));

const register = await import("@/app/api/auth/register/route");
const login = await import("@/app/api/auth/login/route");
const logoutAll = await import("@/app/api/auth/logout-all/route");
const listings = await import("@/app/api/annonces/route");
const one = await import("@/app/api/annonces/[id]/route");
const { resetRateLimits } = await import("@/lib/server/rateLimit");
const { signSession } = await import("@/lib/server/session");

const ORIGIN = { origin: "https://diar-na.test", host: "diar-na.test" };
const post = (body: unknown, headers: Record<string, string> = ORIGIN) =>
  new Request("https://diar-na.test/api", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const listingForm = (extra: Record<string, string> = {}, files = [new File(["x"], "a.jpg", { type: "image/jpeg" })]) => {
  const f = new FormData();
  Object.entries({ titre: "Matelas une place", prix: "15000", categorie: "chambre", etat: "bon", localisation: "vdn", ...extra }).forEach(([k, v]) => f.append(k, v));
  files.forEach((file) => f.append("photos", file));
  return new Request("https://diar-na.test/api/annonces", { method: "POST", headers: ORIGIN, body: f });
};
const loginAs = async (u: U) => jar.set("dn_session", await signSession(u._id, u.tokenVersion));

beforeEach(() => {
  jar.clear();
  resetRateLimits();
});

describe("inscription et connexion", () => {
  it("crée le compte, ouvre une session, refuse les doublons", async () => {
    const res = await register.POST(post({ nom: "Awa Diop", tel: "77 111 22 33", password: "campus2026" }));
    expect(res.status).toBe(201);
    expect(jar.has("dn_session")).toBe(true);
    const stored = users.find((u) => u.tel === "221771112233")!;
    expect(stored.passwordHash).not.toContain("campus2026"); // jamais en clair
    expect(await bcrypt.compare("campus2026", stored.passwordHash)).toBe(true);
    const dup = await register.POST(post({ nom: "Autre", tel: "+221771112233", password: "campus2026" }));
    expect(dup.status).toBe(409);
  });
  it("mot de passe faible et requête d'un autre site refusés", async () => {
    expect((await register.POST(post({ nom: "Bob", tel: "771112244", password: "123" }))).status).toBe(400);
    expect((await register.POST(post({ nom: "Bob", tel: "771112244", password: "campus2026" }, { origin: "https://evil.com", host: "diar-na.test" }))).status).toBe(403);
  });
  it("message identique pour numéro inconnu et mauvais mot de passe", async () => {
    const a = await (await login.POST(post({ tel: "771112233", password: "mauvais1" }))).json();
    const b = await (await login.POST(post({ tel: "779999999", password: "mauvais1" }))).json();
    expect(a.error).toBe(b.error);
    const injection = await login.POST(post({ tel: { $ne: null }, password: { $ne: null } }));
    expect(injection.status).toBe(401);
  });
  it("bloque la force brute après 5 essais sur un numéro", async () => {
    for (let i = 0; i < 5; i++) expect((await login.POST(post({ tel: "771112233", password: `essai${i}x` }))).status).toBe(401);
    const blocked = await login.POST(post({ tel: "771112233", password: "campus2026" }));
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("retry-after")).toBeTruthy();
  });
  it("bon mot de passe → session", async () => {
    const res = await login.POST(post({ tel: "+221 77 111 22 33", password: "campus2026" }));
    expect(res.status).toBe(200);
    expect(jar.has("dn_session")).toBe(true);
  });
});

describe("annonces : droits", () => {
  let awa: U, bob: U, id: string;

  it("publier exige d'être connecté", async () => {
    expect((await listings.POST(listingForm())).status).toBe(401);
  });

  it("le vendeur et son numéro viennent du compte, jamais du formulaire", async () => {
    awa = users.find((u) => u.tel === "221771112233")!;
    await loginAs(awa);
    const res = await listings.POST(listingForm({ whatsapp: "221700000000", owner: "000000000000000000000000", vendeurNom: "Faux" }));
    expect(res.status).toBe(201);
    id = (await res.json()).id;
    const a = annonces.find((x) => x._id === id)!;
    expect(a.whatsapp).toBe("221771112233");
    expect(String(a.owner)).toBe(awa._id);
    expect(a.vendeurNom).toBe("Awa Diop");
  });

  it("photos : au moins une, quatre au maximum, contenu vérifié", async () => {
    await loginAs(awa);
    expect((await listings.POST(listingForm({}, []))).status).toBe(400);
    const five = Array.from({ length: 5 }, (_, i) => new File(["x"], `${i}.jpg`, { type: "image/jpeg" }));
    expect((await listings.POST(listingForm({}, five))).status).toBe(400);
    expect((await listings.POST(listingForm({}, [new File(["x"], "virus.txt")]))).status).toBe(400);
  });

  it("un autre étudiant ne peut ni modifier ni supprimer", async () => {
    await register.POST(post({ nom: "Bob Ndiaye", tel: "761234567", password: "campus2026" }));
    bob = users.find((u) => u.tel === "221761234567")!;
    await loginAs(bob);
    const patch = new Request("https://diar-na.test/api/annonces/x", { method: "PATCH", headers: { ...ORIGIN, "content-type": "application/json" }, body: JSON.stringify({ prix: 1 }) });
    expect((await one.PATCH(patch, ctx(id))).status).toBe(403);
    expect((await one.DELETE(new Request("https://diar-na.test", { method: "DELETE", headers: ORIGIN }), ctx(id))).status).toBe(403);
    expect(annonces.find((x) => x._id === id)!.prix).toBe(15000);
  });

  it("le vendeur modifie le statut sans toucher aux champs protégés", async () => {
    await loginAs(awa);
    const body = JSON.stringify({ statut: "vendu", owner: bob._id, whatsapp: "221700000000" });
    const res = await one.PATCH(new Request("https://diar-na.test", { method: "PATCH", headers: { ...ORIGIN, "content-type": "application/json" }, body }), ctx(id));
    expect(res.status).toBe(200);
    const a = annonces.find((x) => x._id === id)!;
    expect(a.statut).toBe("vendu");
    expect(String(a.owner)).toBe(awa._id);
    expect(a.whatsapp).toBe("221771112233");
  });

  it("le numéro du vendeur n'est visible que par les membres connectés", async () => {
    const anon = await (await one.GET(new Request("https://diar-na.test"), ctx(id))).json();
    expect(anon.listing.whatsapp).toBeNull();
    await loginAs(bob);
    const member = await (await one.GET(new Request("https://diar-na.test"), ctx(id))).json();
    expect(member.listing.whatsapp).toBe("221771112233");
    expect(member.listing.isOwner).toBe(false);
  });

  it("« se déconnecter partout » révoque les anciennes sessions", async () => {
    await loginAs(awa);
    const old = jar.get("dn_session")!;
    expect((await logoutAll.POST(new Request("https://diar-na.test", { method: "POST", headers: ORIGIN }))).status).toBe(200);
    jar.set("dn_session", old); // jeton volé réutilisé
    expect((await listings.POST(listingForm())).status).toBe(401);
  });

  it("le vendeur supprime son annonce", async () => {
    awa = users.find((u) => u.tel === "221771112233")!;
    await loginAs(awa);
    expect((await one.DELETE(new Request("https://diar-na.test", { method: "DELETE", headers: ORIGIN }), ctx(id))).status).toBe(200);
    expect(annonces.some((x) => x._id === id)).toBe(false);
  });
});

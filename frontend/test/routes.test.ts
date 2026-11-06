/* eslint-disable @typescript-eslint/no-explicit-any -- base factice minimale pour les tests */
// Routes de l'API avec une base factice en mémoire : droits, protections, UIDT, administration.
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
    if (f.name.endsWith(".txt")) throw new (await import("@/lib/server/http")).ApiError(400, "Format de photo non reconnu");
    return { full: Buffer.from("f"), thumb: Buffer.from("t"), width: 10, height: 10, contentType: "image/webp" };
  },
}));

// ---------- Base factice : égalité, $ne, $in, $type, $or ----------
const oid = () => [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, "0")).join("");
const eq = (a: unknown, b: unknown) => String(a) === String(b);
function match(d: any, f: any): boolean {
  return Object.entries(f ?? {}).every(([k, v]: [string, any]) => {
    if (k === "$or") return v.some((x: any) => match(d, x));
    const val = d[k];
    if (v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).some((x) => x.startsWith("$"))) {
      if ("$ne" in v) return !eq(val, v.$ne);
      if ("$in" in v) return v.$in.some((x: unknown) => eq(x, val));
      if ("$type" in v) return typeof val === v.$type;
      if ("$exists" in v) return (val !== undefined) === v.$exists;
      return true;
    }
    return eq(val, v);
  });
}
function model(rows: any[], defaults: Record<string, unknown> = {}) {
  const q = (v: any) => ({ select: () => q(v), lean: () => q(v), sort: () => q(v), limit: () => q(v), then: (r: any, j: any) => Promise.resolve(v).then(r, j) });
  const doc = (r: any) => r && Object.assign(Object.create({
    save: async function (this: any) { Object.assign(r, this); },
    deleteOne: async () => rows.splice(rows.indexOf(r), 1),
  }), r);
  const update = (r: any, u: any) => {
    if (u.$set) Object.assign(r, u.$set);
    if (u.$unset) for (const k of Object.keys(u.$unset)) delete r[k];
    if (u.$inc) for (const [k, n] of Object.entries(u.$inc)) r[k] = (r[k] ?? 0) + (n as number);
    if (!u.$set && !u.$inc && !u.$unset) Object.assign(r, u);
  };
  return {
    rows,
    exists: async (f: any) => rows.some((r) => match(r, f)),
    countDocuments: async (f: any) => rows.filter((r) => match(r, f)).length,
    create: async (d: any) => { const r = { _id: oid(), createdAt: new Date(), ...defaults, ...d }; rows.push(r); return doc(r); },
    insertMany: async (list: any[]) => list.map((d) => { const r = { _id: oid(), ...d }; rows.push(r); return r; }),
    findOne: (f: any) => q(doc(rows.find((r) => match(r, f)) ?? null)),
    findById: (id: string) => q(doc(rows.find((r) => eq(r._id, id)) ?? null)),
    find: (f: any) => q(rows.filter((r) => match(r, f))),
    updateOne: async (f: any, u: any) => { const r = rows.find((x) => match(x, f)); if (r) update(r, u); },
    updateMany: async (f: any, u: any) => rows.filter((x) => match(x, f)).forEach((r) => update(r, u)),
    deleteOne: async (f: any) => { const i = rows.findIndex((x) => match(x, f)); if (i >= 0) rows.splice(i, 1); },
    deleteMany: async (f: any) => { for (let i = rows.length - 1; i >= 0; i--) if (match(rows[i], f)) rows.splice(i, 1); },
  };
}
const db = { users: [] as any[], annonces: [] as any[], images: [] as any[], reports: [] as any[], logs: [] as any[] };
vi.mock("@/lib/server/models", () => ({
  searchable: (s: string) => s,
  REPORT_REASONS: [{ value: "arnaque" }, { value: "interdit" }, { value: "inapproprie" }, { value: "doublon" }, { value: "autre" }],
  User: model(db.users, { tokenVersion: 0, role: "user", status: "active" }),
  Annonce: model(db.annonces, { statut: "disponible", hidden: false, views: 0, contacts: 0 }),
  AnnonceImage: model(db.images),
  Report: model(db.reports, { status: "ouvert" }),
  AdminLog: model(db.logs),
}));

process.env.ADMIN_EMAIL = "tourebirame07@gmail.com";
process.env.ADMIN_PASSWORD = "Super-Admin-2026!";

const register = await import("@/app/api/auth/register/route");
const login = await import("@/app/api/auth/login/route");
const addEmail = await import("@/app/api/auth/email/route");
const logoutAll = await import("@/app/api/auth/logout-all/route");
const listings = await import("@/app/api/annonces/route");
const one = await import("@/app/api/annonces/[id]/route");
const report = await import("@/app/api/annonces/[id]/report/route");
const adminLoginRoute = await import("@/app/api/admin/login/route");
const adminUsers = await import("@/app/api/admin/users/route");
const adminUser = await import("@/app/api/admin/users/[id]/route");
const adminListing = await import("@/app/api/admin/annonces/[id]/route");
const { resetRateLimits } = await import("@/lib/server/rateLimit");
const { signSession } = await import("@/lib/server/session");

const ORIGIN = { origin: "https://diar-na.test", host: "diar-na.test" };
const req = (method: string, body?: unknown, headers: Record<string, string> = ORIGIN) =>
  new Request("https://diar-na.test/api", { method, headers: { "content-type": "application/json", ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
const post = (body: unknown, headers?: Record<string, string>) => req("POST", body, headers);
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const listingForm = (extra: Record<string, string> = {}, files = [new File(["x"], "a.jpg", { type: "image/jpeg" })]) => {
  const f = new FormData();
  Object.entries({ titre: "Matelas une place", prix: "15000", categorie: "chambre", etat: "bon", localisation: "vdn", ...extra }).forEach(([k, v]) => f.append(k, v));
  files.forEach((file) => f.append("photos", file));
  return new Request("https://diar-na.test/api/annonces", { method: "POST", headers: ORIGIN, body: f });
};
const byEmail = (e: string) => db.users.find((u) => u.email === e)!;
const loginAs = async (u: any) => jar.set("dn_session", await signSession(String(u._id), u.tokenVersion ?? 0));
const AWA = { nom: "Awa Diop", email: "awa.diop@univ-thies.sn", tel: "77 111 22 33", password: "campus2026" };

beforeEach(() => {
  jar.clear();
  resetRateLimits();
});

describe("inscription réservée à l'UIDT", () => {
  it("email @univ-thies.sn exigé ; +221 ajouté automatiquement ; session ouverte", async () => {
    expect((await register.POST(post({ ...AWA, email: "awa@gmail.com" }))).status).toBe(400);
    expect((await register.POST(post({ ...AWA, email: "awa@univ-thies.sn.evil.com" }))).status).toBe(400);
    const res = await register.POST(post({ ...AWA, tel: "+221 77 111 22 33" }));
    expect(res.status).toBe(201);
    const u = byEmail(AWA.email);
    expect(u.tel).toBe("221771112233");
    expect(u.role).toBe("user");
    expect(await bcrypt.compare("campus2026", u.passwordHash)).toBe(true);
    expect(u.passwordHash).not.toContain("campus2026");
    expect(jar.has("dn_session")).toBe(true);
  });
  it("doublons refusés (email et numéro)", async () => {
    expect((await register.POST(post({ ...AWA, tel: "761234500" }))).status).toBe(409);
    expect((await register.POST(post({ ...AWA, email: "autre@univ-thies.sn" }))).status).toBe(409);
  });
  it("requête venant d'un autre site refusée", async () => {
    expect((await register.POST(post({ ...AWA, email: "x@univ-thies.sn", tel: "761112233" }, { origin: "https://evil.com", host: "diar-na.test" }))).status).toBe(403);
  });
});

describe("connexion", () => {
  it("par email universitaire ou par numéro, message identique en cas d'échec", async () => {
    expect((await login.POST(post({ identifiant: "AWA.DIOP@univ-thies.sn", password: "campus2026" }))).status).toBe(200);
    expect((await login.POST(post({ identifiant: "77 111 22 33", password: "campus2026" }))).status).toBe(200);
    const a = await (await login.POST(post({ identifiant: AWA.email, password: "mauvais1" }))).json();
    const b = await (await login.POST(post({ identifiant: "inconnu@univ-thies.sn", password: "mauvais1" }))).json();
    expect(a.error).toBe(b.error);
    expect((await login.POST(post({ identifiant: { $ne: null }, password: { $ne: null } }))).status).toBe(401);
  });
  it("force brute bloquée après 5 essais sur un compte", async () => {
    for (let i = 0; i < 5; i++) expect((await login.POST(post({ identifiant: AWA.email, password: `essai${i}x` }))).status).toBe(401);
    expect((await login.POST(post({ identifiant: AWA.email, password: "campus2026" }))).status).toBe(429);
  });
});

describe("annonces : droits", () => {
  let id: string;
  it("publier exige d'être connecté", async () => {
    expect((await listings.POST(listingForm())).status).toBe(401);
  });
  it("ancien compte sans email UIDT : publication refusée jusqu'à l'ajout de l'email", async () => {
    const legacy = await (await import("@/lib/server/models")).User.create({ nom: "Ancien", tel: "221701112233", passwordHash: "x" });
    await loginAs(legacy);
    expect((await listings.POST(listingForm())).status).toBe(403);
    expect((await addEmail.POST(post({ email: "ancien@gmail.com" }))).status).toBe(400);
    expect((await addEmail.POST(post({ email: AWA.email }))).status).toBe(409); // déjà pris
    expect((await addEmail.POST(post({ email: "ancien.compte@univ-thies.sn" }))).status).toBe(200);
    expect((await listings.POST(listingForm())).status).toBe(201);
  });
  it("le vendeur et son numéro viennent du compte, jamais du formulaire", async () => {
    await loginAs(byEmail(AWA.email));
    const res = await listings.POST(listingForm({ whatsapp: "221700000000", owner: "000000000000000000000000" }));
    expect(res.status).toBe(201);
    id = (await res.json()).id;
    const a = db.annonces.find((x) => x._id === id)!;
    expect(a.whatsapp).toBe("221771112233");
    expect(String(a.owner)).toBe(String(byEmail(AWA.email)._id));
  });
  it("photos : au moins une, quatre au maximum, contenu vérifié", async () => {
    await loginAs(byEmail(AWA.email));
    expect((await listings.POST(listingForm({}, []))).status).toBe(400);
    expect((await listings.POST(listingForm({}, Array.from({ length: 5 }, (_, i) => new File(["x"], `${i}.jpg`))))).status).toBe(400);
    expect((await listings.POST(listingForm({}, [new File(["x"], "virus.txt")]))).status).toBe(400);
  });
  it("un autre étudiant ne peut ni modifier ni supprimer", async () => {
    await register.POST(post({ nom: "Bob Ndiaye", email: "bob.ndiaye@univ-thies.sn", tel: "761234567", password: "campus2026" }));
    await loginAs(byEmail("bob.ndiaye@univ-thies.sn"));
    expect((await one.PATCH(req("PATCH", { prix: 1 }), ctx(id))).status).toBe(403);
    expect((await one.DELETE(req("DELETE"), ctx(id))).status).toBe(403);
  });
  it("numéro visible seulement par les étudiants connectés avec email UIDT", async () => {
    expect((await (await one.GET(req("GET"), ctx(id))).json()).listing.whatsapp).toBeNull();
    await loginAs(byEmail("bob.ndiaye@univ-thies.sn"));
    expect((await (await one.GET(req("GET"), ctx(id))).json()).listing.whatsapp).toBe("221771112233");
  });
  it("signalements : 3 étudiants distincts → annonce masquée automatiquement", async () => {
    const reporters = ["bob.ndiaye@univ-thies.sn"];
    for (const [i, e] of ["c1@univ-thies.sn", "c2@univ-thies.sn"].entries()) {
      await register.POST(post({ nom: `Camarade ${i}`, email: e, tel: `76100000${i}`, password: "campus2026" }));
      reporters.push(e);
    }
    for (const e of reporters) {
      await loginAs(byEmail(e));
      expect((await report.POST(post({ reason: "arnaque" }), ctx(id))).status).toBe(201);
    }
    expect((await report.POST(post({ reason: "arnaque" }), ctx(id))).status).toBe(409); // pas deux fois
    expect(db.annonces.find((x) => x._id === id)!.hidden).toBe(true);
    expect((await one.GET(req("GET"), ctx(id))).status).toBe(404); // invisible des autres
  });
  it("« se déconnecter partout » révoque les anciennes sessions", async () => {
    const awa = byEmail(AWA.email);
    await loginAs(awa);
    const old = jar.get("dn_session")!;
    expect((await logoutAll.POST(req("POST"))).status).toBe(200);
    jar.set("dn_session", old);
    expect((await listings.POST(listingForm())).status).toBe(401);
  });
});

describe("administration", () => {
  const superLogin = () => adminLoginRoute.POST(post({ email: "TourebIrame07@gmail.com", password: "Super-Admin-2026!" }));

  it("un étudiant n'a aucun accès à l'API admin", async () => {
    await loginAs(byEmail("bob.ndiaye@univ-thies.sn"));
    expect((await adminUsers.POST(post({ role: "user", nom: "X", email: "x@univ-thies.sn", tel: "771010101", password: "campus2026" }))).status).toBe(403);
    expect((await adminListing.DELETE(req("DELETE"), ctx(db.annonces[0]._id))).status).toBe(403);
    expect((await adminLoginRoute.POST(post({ email: "bob.ndiaye@univ-thies.sn", password: "campus2026" }))).status).toBe(401);
  });
  it("super-admin : mot de passe des variables d'environnement, compte créé au premier passage", async () => {
    expect((await adminLoginRoute.POST(post({ email: "tourebirame07@gmail.com", password: "mauvais-mot-de-passe" }))).status).toBe(401);
    expect((await superLogin()).status).toBe(200);
    const admin = byEmail("tourebirame07@gmail.com");
    expect(admin.role).toBe("admin");
    expect(jar.has("dn_session")).toBe(true);
  });
  it("pardonne les erreurs de saisie de Render (guillemets, espaces, NOM=valeur)", async () => {
    for (const raw of ['"Super-Admin-2026!"', " Super-Admin-2026!\n", "ADMIN_PASSWORD=Super-Admin-2026!"]) {
      process.env.ADMIN_PASSWORD = raw;
      expect((await adminLoginRoute.POST(post({ email: " tourebirame07@gmail.com ", password: "Super-Admin-2026! " }))).status).toBe(200);
    }
    process.env.ADMIN_EMAIL = "'tourebirame07@gmail.com'";
    expect((await superLogin()).status).toBe(200);
    process.env.ADMIN_EMAIL = "tourebirame07@gmail.com";
    process.env.ADMIN_PASSWORD = "Super-Admin-2026!";
  });
  it("crée un étudiant (email UIDT exigé) et un admin (tout email)", async () => {
    await superLogin();
    expect((await adminUsers.POST(post({ role: "user", nom: "Nouvel Étudiant", email: "nouveau@gmail.com", tel: "771010101", password: "campus2026" }))).status).toBe(400);
    expect((await adminUsers.POST(post({ role: "user", nom: "Nouvel Étudiant", email: "nouveau@univ-thies.sn", tel: "771010101", password: "campus2026" }))).status).toBe(201);
    expect((await adminUsers.POST(post({ role: "admin", nom: "Modérateur", email: "modo@neodigital.sn", tel: "", password: "modo2026x" }))).status).toBe(201);
    expect(byEmail("modo@neodigital.sn").role).toBe("admin");
    expect(db.logs.some((l) => l.action === "Création d'utilisateur")).toBe(true);
  });
  it("change les rôles ; la rétrogradation est immédiate", async () => {
    await superLogin();
    const bob = byEmail("bob.ndiaye@univ-thies.sn");
    expect((await adminUser.PATCH(req("PATCH", { action: "role", role: "admin" }), ctx(bob._id))).status).toBe(200);
    expect(bob.role).toBe("admin");
    await loginAs(bob);
    expect((await adminUsers.POST(post({ role: "admin", nom: "Test", email: "t@x.sn", password: "test2026x" }))).status).toBe(201);
    await superLogin();
    expect((await adminUser.PATCH(req("PATCH", { action: "role", role: "user" }), ctx(bob._id))).status).toBe(200);
    jar.set("dn_session", await signSession(String(bob._id), 0)); // ancien jeton de Bob
    expect((await adminUsers.POST(post({ role: "admin", nom: "Test2", email: "t2@x.sn", password: "test2026x" }))).status).toBe(401);
  });
  it("le super-admin est protégé ; on ne peut pas se suspendre soi-même", async () => {
    await superLogin();
    const sup = byEmail("tourebirame07@gmail.com");
    expect((await adminUser.PATCH(req("PATCH", { action: "role", role: "user" }), ctx(sup._id))).status).toBe(403);
    expect((await adminUser.DELETE(req("DELETE"), ctx(sup._id))).status).toBe(403);
    const modo = byEmail("modo@neodigital.sn");
    await adminUser.PATCH(req("PATCH", { action: "password", password: "modo2026y" }), ctx(modo._id));
    await loginAs(byEmail("modo@neodigital.sn"));
    expect((await adminUser.PATCH(req("PATCH", { action: "ban" }), ctx(sup._id))).status).toBe(403);
    expect((await adminUser.PATCH(req("PATCH", { action: "ban" }), ctx(modo._id))).status).toBe(400);
  });
  it("suspension : connexion refusée, annonces masquées ; réactivation", async () => {
    await superLogin();
    const awa = byEmail(AWA.email);
    expect((await adminUser.PATCH(req("PATCH", { action: "ban", reason: "Arnaques répétées" }), ctx(awa._id))).status).toBe(200);
    const res = await login.POST(post({ identifiant: AWA.email, password: "campus2026" }));
    expect(res.status).toBe(403);
    expect((await res.json()).error).toContain("Arnaques répétées");
    expect(db.annonces.filter((a) => String(a.owner) === String(awa._id)).every((a) => a.hidden)).toBe(true);
    await superLogin();
    await adminUser.PATCH(req("PATCH", { action: "unban" }), ctx(awa._id));
    expect((await login.POST(post({ identifiant: AWA.email, password: "campus2026" }))).status).toBe(200);
  });
  it("modère une annonce puis supprime un compte avec toutes ses annonces", async () => {
    await superLogin();
    const target = db.annonces[0]._id;
    expect((await adminListing.PATCH(req("PATCH", { action: "status", statut: "vendu" }), ctx(target))).status).toBe(200);
    const awa = byEmail(AWA.email);
    const before = db.annonces.length;
    expect((await adminUser.DELETE(req("DELETE"), ctx(awa._id))).status).toBe(200);
    expect(db.users.some((u) => u.email === AWA.email)).toBe(false);
    expect(db.annonces.length).toBeLessThan(before);
    expect(db.logs.at(-1).action).toBe("Suppression de compte");
  });
});

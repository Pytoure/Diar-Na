import "server-only";
import mongoose from "mongoose";
import { searchable } from "./models";
import { db } from "./db";
import { AdminLog, Annonce, Report, User } from "./models";

export const ADMIN_PAGE = 25;
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const page = (p?: string) => Math.max(1, Math.min(10_000, parseInt(p ?? "1", 10) || 1));

// ---------------- Annonces ----------------
export async function adminListings(sp: { q?: string; statut?: string; categorie?: string; vue?: string; tri?: string; page?: string }) {
  await db();
  const filter: Record<string, unknown> = {};
  if (sp.q?.trim()) filter.search = { $regex: escapeRegex(searchable(sp.q.trim().slice(0, 60))) };
  if (sp.statut && ["disponible", "reserve", "vendu"].includes(sp.statut)) filter.statut = sp.statut;
  if (sp.categorie && /^[a-z-]{2,20}$/.test(sp.categorie)) filter.categorie = sp.categorie;
  if (sp.vue === "masquees") filter.hidden = true;
  const sorts: Record<string, Record<string, 1 | -1>> = {
    recent: { createdAt: -1 }, ancien: { createdAt: 1 }, prix: { prix: -1 }, vues: { views: -1 }, contacts: { contacts: -1 },
  };
  const p = page(sp.page);
  const [rows, total] = await Promise.all([
    Annonce.find(filter).sort(sorts[sp.tri ?? "recent"] ?? sorts.recent).skip((p - 1) * ADMIN_PAGE).limit(ADMIN_PAGE)
      .select("titre prix categorie localisation statut hidden views contacts images vendeurNom owner createdAt").lean(),
    Annonce.countDocuments(filter),
  ]);
  const reportCounts = await Report.aggregate<{ _id: mongoose.Types.ObjectId; n: number }>([
    { $match: { annonce: { $in: rows.map((r) => r._id) }, status: "ouvert" } },
    { $group: { _id: "$annonce", n: { $sum: 1 } } },
  ]);
  const reports = new Map(reportCounts.map((r) => [String(r._id), r.n]));
  return {
    total, page: p, pages: Math.max(1, Math.ceil(total / ADMIN_PAGE)),
    rows: rows.map((a) => ({
      id: String(a._id), titre: a.titre, prix: a.prix, categorie: a.categorie, localisation: a.localisation, statut: a.statut,
      hidden: Boolean(a.hidden), views: a.views ?? 0, contacts: a.contacts ?? 0, cover: String(a.images?.[0] ?? ""),
      vendeur: a.vendeurNom, ownerId: String(a.owner), createdAt: new Date(a.createdAt).toISOString(), reports: reports.get(String(a._id)) ?? 0,
    })),
  };
}

// ---------------- Utilisateurs ----------------
export async function adminUsers(sp: { q?: string; role?: string; statut?: string; tri?: string; page?: string }) {
  await db();
  const match: Record<string, unknown> = {};
  if (sp.q?.trim()) {
    const rx = { $regex: escapeRegex(sp.q.trim().slice(0, 60)), $options: "i" };
    match.$or = [{ nom: rx }, { email: rx }, { tel: rx }];
  }
  if (sp.role === "admin" || sp.role === "user") match.role = sp.role === "user" ? { $ne: "admin" } : "admin";
  if (sp.statut === "suspendus") match.status = "banned";
  if (sp.statut === "sans-email") match.email = { $exists: false };
  const sorts: Record<string, Record<string, 1 | -1>> = {
    recent: { createdAt: -1 }, ancien: { createdAt: 1 }, annonces: { annonces: -1 }, ventes: { ventes: -1 }, connexion: { lastLoginAt: -1 },
  };
  const p = page(sp.page);
  const [rows, total] = await Promise.all([
    User.aggregate([
      { $match: match },
      { $lookup: { from: "annonces", localField: "_id", foreignField: "owner", as: "a", pipeline: [{ $project: { statut: 1, prix: 1 } }] } },
      { $addFields: {
        annonces: { $size: "$a" },
        ventes: { $size: { $filter: { input: "$a", cond: { $eq: ["$$this.statut", "vendu"] } } } },
        gmv: { $sum: { $map: { input: { $filter: { input: "$a", cond: { $eq: ["$$this.statut", "vendu"] } } }, in: "$$this.prix" } } },
      } },
      { $sort: { ...(sorts[sp.tri ?? "recent"] ?? sorts.recent), _id: -1 } },
      { $skip: (p - 1) * ADMIN_PAGE },
      { $limit: ADMIN_PAGE },
      { $project: { nom: 1, email: 1, tel: 1, role: 1, status: 1, createdAt: 1, lastLoginAt: 1, annonces: 1, ventes: 1, gmv: 1 } },
    ]),
    User.countDocuments(match),
  ]);
  return {
    total, page: p, pages: Math.max(1, Math.ceil(total / ADMIN_PAGE)),
    rows: rows.map((u) => ({
      id: String(u._id), nom: u.nom as string, email: (u.email as string) ?? "", tel: (u.tel as string) ?? "", role: (u.role as string) ?? "user",
      status: (u.status as string) ?? "active", createdAt: new Date(u.createdAt).toISOString(), lastLoginAt: u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : null,
      annonces: u.annonces as number, ventes: u.ventes as number, gmv: u.gmv as number,
    })),
  };
}

export async function adminUser(id: string) {
  if (!/^[a-f\d]{24}$/i.test(id)) return null;
  await db();
  const u = await User.findById(id).select("nom email tel role status banReason createdAt lastLoginAt").lean();
  if (!u) return null;
  const [listings, reportsMade] = await Promise.all([
    Annonce.find({ owner: id }).sort({ createdAt: -1 }).select("titre prix statut hidden views contacts images createdAt").lean(),
    Report.countDocuments({ reporter: id }),
  ]);
  const sold = listings.filter((l) => l.statut === "vendu");
  return {
    id: String(u._id), nom: u.nom, email: u.email ?? "", tel: u.tel ?? "", role: u.role ?? "user", status: u.status ?? "active", banReason: u.banReason ?? "",
    createdAt: new Date(u.createdAt).toISOString(), lastLoginAt: u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : null, reportsMade,
    stats: { annonces: listings.length, ventes: sold.length, gmv: sold.reduce((n, l) => n + l.prix, 0), vues: listings.reduce((n, l) => n + (l.views ?? 0), 0), contacts: listings.reduce((n, l) => n + (l.contacts ?? 0), 0) },
    listings: listings.map((a) => ({ id: String(a._id), titre: a.titre, prix: a.prix, statut: a.statut, hidden: Boolean(a.hidden), views: a.views ?? 0, contacts: a.contacts ?? 0, cover: String(a.images?.[0] ?? ""), createdAt: new Date(a.createdAt).toISOString() })),
  };
}

// ---------------- Signalements ----------------
export async function adminReports(status: string) {
  await db();
  const st = ["ouvert", "traite", "rejete"].includes(status) ? status : "ouvert";
  const rows = await Report.aggregate([
    { $match: { status: st } },
    { $sort: { createdAt: -1 } },
    { $limit: 100 },
    { $lookup: { from: "annonces", localField: "annonce", foreignField: "_id", as: "a", pipeline: [{ $project: { titre: 1, prix: 1, hidden: 1, images: 1, vendeurNom: 1, owner: 1 } }] } },
    { $lookup: { from: "users", localField: "reporter", foreignField: "_id", as: "r", pipeline: [{ $project: { nom: 1, email: 1 } }] } },
    { $lookup: { from: "reports", localField: "annonce", foreignField: "annonce", as: "all", pipeline: [{ $match: { status: "ouvert" } }, { $project: { _id: 1 } }] } },
  ]);
  return rows.map((r) => {
    const a = r.a[0];
    return {
      id: String(r._id), reason: r.reason as string, details: (r.details as string) ?? "", createdAt: new Date(r.createdAt).toISOString(), openOnListing: r.all.length as number,
      reporter: r.r[0] ? { id: String(r.r[0]._id), nom: r.r[0].nom as string, email: (r.r[0].email as string) ?? "" } : null,
      annonce: a ? { id: String(a._id), titre: a.titre as string, prix: a.prix as number, hidden: Boolean(a.hidden), cover: String(a.images?.[0] ?? ""), vendeur: a.vendeurNom as string, ownerId: String(a.owner) } : null,
    };
  });
}

export async function adminReportCounts() {
  await db();
  const rows = await Report.aggregate<{ _id: string; n: number }>([{ $group: { _id: "$status", n: { $sum: 1 } } }]);
  return Object.fromEntries(rows.map((r) => [r._id, r.n])) as Record<string, number>;
}

// ---------------- Journal ----------------
export async function adminLogs(p?: string) {
  await db();
  const pg = page(p);
  const [rows, total] = await Promise.all([
    AdminLog.find({}).sort({ createdAt: -1 }).skip((pg - 1) * 50).limit(50).lean(),
    AdminLog.countDocuments({}),
  ]);
  return {
    total, page: pg, pages: Math.max(1, Math.ceil(total / 50)),
    rows: rows.map((l) => ({ id: String(l._id), action: l.action, actor: l.actor, targetType: l.targetType, targetId: l.targetId, details: l.details, ip: l.ip, createdAt: new Date(l.createdAt).toISOString() })),
  };
}

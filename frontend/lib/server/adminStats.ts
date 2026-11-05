import "server-only";
import { db } from "./db";
import { Annonce, Report, User } from "./models";

const DAY = 86_400_000;
const since = (days: number) => new Date(Date.now() - days * DAY);
const between = (from: number, to: number) => ({ $gte: since(from), $lt: since(to) });

export type Point = { date: string; value: number };
type Group = { _id: string | null; count: number; sold?: number; active?: number; avgPrice?: number; gmv?: number; views?: number; contacts?: number };

/** Série quotidienne complète (les jours sans activité valent 0). */
function fillDays(rows: { _id: string; n: number }[], days: number): Point[] {
  const byDay = new Map(rows.map((r) => [r._id, r.n]));
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(Date.now() - (days - 1 - i) * DAY).toISOString().slice(0, 10);
    return { date, value: byDay.get(date) ?? 0 };
  });
}
const perDay = (field: string) => [
  { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: `$${field}`, timezone: "Africa/Dakar" } }, n: { $sum: 1 } } },
];

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Tous les chiffres du tableau de bord, en une passe de requêtes parallèles. */
export async function getDashboard() {
  await db();
  const notHidden = { hidden: { $ne: true } };
  const [
    usersTotal, users30, usersPrev30, users7, usersToday, usersWithEmail, admins, banned, active7,
    listingsTotal, listings30, listingsPrev30, listings7, hiddenCount,
    statusRows, sold30, soldPrev30, gmvRows, gmv30Rows, priceRows, sellRows,
    signupsDaily, listingsDaily, salesDaily,
    byCategory, byCampus, byCondition, heat,
    sellersRows, sellersWithSale, topListings, topSellers,
    openReports, recentUsers, recentListings,
  ] = await Promise.all([
    User.countDocuments({ role: { $ne: "admin" } }),
    User.countDocuments({ role: { $ne: "admin" }, createdAt: { $gte: since(30) } }),
    User.countDocuments({ role: { $ne: "admin" }, createdAt: between(60, 30) }),
    User.countDocuments({ role: { $ne: "admin" }, createdAt: { $gte: since(7) } }),
    User.countDocuments({ role: { $ne: "admin" }, createdAt: { $gte: since(1) } }),
    User.countDocuments({ email: { $type: "string" }, role: { $ne: "admin" } }),
    User.countDocuments({ role: "admin" }),
    User.countDocuments({ status: "banned" }),
    User.countDocuments({ role: { $ne: "admin" }, lastLoginAt: { $gte: since(7) } }),
    Annonce.countDocuments({}),
    Annonce.countDocuments({ createdAt: { $gte: since(30) } }),
    Annonce.countDocuments({ createdAt: between(60, 30) }),
    Annonce.countDocuments({ createdAt: { $gte: since(7) } }),
    Annonce.countDocuments({ hidden: true }),
    Annonce.aggregate<Group>([{ $group: { _id: "$statut", count: { $sum: 1 }, views: { $sum: "$views" }, contacts: { $sum: "$contacts" } } }]),
    Annonce.countDocuments({ statut: "vendu", soldAt: { $gte: since(30) } }),
    Annonce.countDocuments({ statut: "vendu", soldAt: between(60, 30) }),
    Annonce.aggregate([{ $match: { statut: "vendu" } }, { $group: { _id: null, gmv: { $sum: "$prix" } } }]),
    Annonce.aggregate([{ $match: { statut: "vendu", soldAt: { $gte: since(30) } } }, { $group: { _id: null, gmv: { $sum: "$prix" } } }]),
    Annonce.find({ ...notHidden, statut: { $ne: "vendu" }, prix: { $gt: 0 } }).select("prix -_id").limit(5000).lean(),
    Annonce.find({ statut: "vendu", soldAt: { $ne: null } }).select("createdAt soldAt -_id").sort({ soldAt: -1 }).limit(2000).lean(),
    User.aggregate([{ $match: { role: { $ne: "admin" }, createdAt: { $gte: since(30) } } }, ...perDay("createdAt")]),
    Annonce.aggregate([{ $match: { createdAt: { $gte: since(30) } } }, ...perDay("createdAt")]),
    Annonce.aggregate([{ $match: { statut: "vendu", soldAt: { $gte: since(30) } } }, ...perDay("soldAt")]),
    Annonce.aggregate<Group>([
      { $group: {
        _id: "$categorie", count: { $sum: 1 },
        active: { $sum: { $cond: [{ $in: ["$statut", ["disponible", "reserve"]] }, 1, 0] } },
        sold: { $sum: { $cond: [{ $eq: ["$statut", "vendu"] }, 1, 0] } },
        avgPrice: { $avg: "$prix" },
        gmv: { $sum: { $cond: [{ $eq: ["$statut", "vendu"] }, "$prix", 0] } },
        views: { $sum: "$views" }, contacts: { $sum: "$contacts" },
      } },
      { $sort: { count: -1 } },
    ]),
    Annonce.aggregate<Group>([{ $group: { _id: "$localisation", count: { $sum: 1 }, sold: { $sum: { $cond: [{ $eq: ["$statut", "vendu"] }, 1, 0] } } } }, { $sort: { count: -1 } }]),
    Annonce.aggregate<Group>([{ $group: { _id: "$etat", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Annonce.aggregate<{ _id: { d: number; h: number }; n: number }>([
      { $match: { createdAt: { $gte: since(90) } } },
      { $group: { _id: { d: { $dayOfWeek: { date: "$createdAt", timezone: "Africa/Dakar" } }, h: { $hour: { date: "$createdAt", timezone: "Africa/Dakar" } } }, n: { $sum: 1 } } },
    ]),
    Annonce.distinct("owner"),
    Annonce.distinct("owner", { statut: "vendu" }),
    Annonce.find({}).sort({ views: -1 }).limit(8).select("titre prix statut views contacts images hidden").lean(),
    Annonce.aggregate([
      { $match: { statut: "vendu" } },
      { $group: { _id: "$owner", ventes: { $sum: 1 }, gmv: { $sum: "$prix" } } },
      { $sort: { ventes: -1, gmv: -1 } },
      { $limit: 8 },
      { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "u" } },
      { $project: { ventes: 1, gmv: 1, nom: { $first: "$u.nom" }, email: { $first: "$u.email" } } },
    ]),
    Report.countDocuments({ status: "ouvert" }),
    User.find({}).sort({ createdAt: -1 }).limit(6).select("nom email createdAt role").lean(),
    Annonce.find({}).sort({ createdAt: -1 }).limit(6).select("titre prix statut createdAt images vendeurNom").lean(),
  ]);

  const byStatus = Object.fromEntries(statusRows.map((r) => [r._id ?? "", r.count]));
  const views = statusRows.reduce((n, r) => n + (r.views ?? 0), 0);
  const contacts = statusRows.reduce((n, r) => n + (r.contacts ?? 0), 0);
  const sold = byStatus.vendu ?? 0;
  const days = sellRows.map((r) => (new Date(r.soldAt!).getTime() - new Date(r.createdAt).getTime()) / DAY).filter((x) => x >= 0);

  // Carte de chaleur : 7 jours (lundi → dimanche) × 24 heures.
  const heatmap = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  for (const c of heat) heatmap[(c._id.d + 5) % 7][c._id.h] = c.n; // $dayOfWeek : 1 = dimanche

  return {
    generatedAt: new Date().toISOString(),
    users: { total: usersTotal, last30: users30, prev30: usersPrev30, last7: users7, today: usersToday, withEmail: usersWithEmail, admins, banned, active7 },
    listings: {
      total: listingsTotal, last30: listings30, prev30: listingsPrev30, last7: listings7, hidden: hiddenCount,
      disponible: byStatus.disponible ?? 0, reserve: byStatus.reserve ?? 0, vendu: sold,
      views, contacts,
    },
    sales: {
      total: sold, last30: sold30, prev30: soldPrev30,
      gmv: gmvRows[0]?.gmv ?? 0, gmv30: gmv30Rows[0]?.gmv ?? 0,
      sellThrough: listingsTotal ? sold / listingsTotal : 0,
      medianDaysToSell: median(days),
      medianPrice: median(priceRows.map((p) => p.prix)),
      avgPrice: priceRows.length ? priceRows.reduce((n, p) => n + p.prix, 0) / priceRows.length : 0,
      contactRate: views ? contacts / views : 0,
    },
    sellers: { total: sellersRows.length, withSale: sellersWithSale.length, listingsPerSeller: sellersRows.length ? listingsTotal / sellersRows.length : 0 },
    funnel: [
      { label: "Inscrits", value: usersTotal },
      { label: "Email UIDT renseigné", value: usersWithEmail },
      { label: "Ont publié", value: sellersRows.length },
      { label: "Ont vendu", value: sellersWithSale.length },
    ],
    series: { signups: fillDays(signupsDaily, 30), listings: fillDays(listingsDaily, 30), sales: fillDays(salesDaily, 30) },
    byCategory: byCategory.map((r) => ({ key: r._id ?? "autre", count: r.count, active: r.active ?? 0, sold: r.sold ?? 0, avgPrice: Math.round(r.avgPrice ?? 0), gmv: r.gmv ?? 0, views: r.views ?? 0, contacts: r.contacts ?? 0 })),
    byCampus: byCampus.map((r) => ({ key: r._id ?? "", count: r.count, sold: r.sold ?? 0 })),
    byCondition: byCondition.map((r) => ({ key: r._id ?? "", count: r.count })),
    heatmap,
    topListings: topListings.map((a) => ({ id: String(a._id), titre: a.titre, prix: a.prix, statut: a.statut, views: a.views ?? 0, contacts: a.contacts ?? 0, cover: String(a.images?.[0] ?? ""), hidden: Boolean(a.hidden) })),
    topSellers: topSellers.map((s: { _id: unknown; ventes: number; gmv: number; nom?: string; email?: string }) => ({ id: String(s._id), nom: s.nom ?? "Compte supprimé", email: s.email ?? "", ventes: s.ventes, gmv: s.gmv })),
    openReports,
    recentUsers: recentUsers.map((u) => ({ id: String(u._id), nom: u.nom, email: u.email ?? "", role: u.role ?? "user", createdAt: new Date(u.createdAt).toISOString() })),
    recentListings: recentListings.map((a) => ({ id: String(a._id), titre: a.titre, prix: a.prix, statut: a.statut, vendeur: a.vendeurNom, cover: String(a.images?.[0] ?? ""), createdAt: new Date(a.createdAt).toISOString() })),
  };
}

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;

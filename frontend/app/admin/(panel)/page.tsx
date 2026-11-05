import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { BarList, Funnel, Heatmap, TrendChart } from "@/components/admin/Charts";
import { Badge, Card, Kpi, PageTitle } from "@/components/admin/ui";
import { imageUrl } from "@/lib/api";
import { campusLabel, categoryLabel, conditionLabel } from "@/lib/constants";
import { delta, fmtCompactFcfa, fmtDateTime, fmtFcfa, fmtInt, fmtPct } from "@/lib/format";
import { getDashboard } from "@/lib/server/adminStats";

export const metadata: Metadata = { title: "Vue d'ensemble" };
export const dynamic = "force-dynamic";

const statusTone = { disponible: "green", reserve: "amber", vendu: "dark" } as const;

export default async function AdminOverview() {
  const d = await getDashboard();
  const { users, listings, sales } = d;

  return (
    <div className="space-y-6">
      <PageTitle title="Vue d'ensemble" subtitle={`Données en temps réel · mises à jour le ${fmtDateTime(d.generatedAt)}`} />

      {d.openReports > 0 && (
        <Link href="/admin/signalements" className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 hover:bg-red-100">
          <AlertTriangle className="size-5 shrink-0" />
          <span><strong>{d.openReports} signalement{d.openReports > 1 ? "s" : ""}</strong> en attente de décision.</span>
          <span className="ml-auto font-medium">Traiter →</span>
        </Link>
      )}

      {/* Indicateurs clés : 30 derniers jours comparés aux 30 précédents */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Étudiants inscrits" value={fmtInt(users.total)} change={delta(users.last30, users.prev30)} hint={`+${users.last30} en 30 j`} />
        <Kpi label="Annonces publiées" value={fmtInt(listings.total)} change={delta(listings.last30, listings.prev30)} hint={`+${listings.last30} en 30 j`} />
        <Kpi label="Ventes conclues" value={fmtInt(sales.total)} change={delta(sales.last30, sales.prev30)} hint={`${sales.last30} en 30 j`} />
        <Kpi label="Volume d'affaires (GMV)" value={fmtCompactFcfa(sales.gmv)} hint={`${fmtCompactFcfa(sales.gmv30)} en 30 j`} />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <Kpi label="Actifs (7 j)" value={fmtInt(users.active7)} hint={`${users.today} inscrit(s) aujourd'hui`} />
        <Kpi label="Annonces en ligne" value={fmtInt(listings.disponible + listings.reserve)} hint={`${listings.reserve} réservée(s)`} />
        <Kpi label="Taux d'écoulement" value={fmtPct(sales.sellThrough)} hint="vendues / publiées" />
        <Kpi label="Délai médian de vente" value={`${sales.medianDaysToSell.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} j`} />
        <Kpi label="Prix médian" value={fmtFcfa(sales.medianPrice)} hint={`moy. ${fmtCompactFcfa(sales.avgPrice)}`} />
        <Kpi label="Taux de contact" value={fmtPct(sales.contactRate)} hint={`${fmtInt(listings.contacts)} / ${fmtInt(listings.views)} vues`} />
      </div>

      {/* Tendances */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Inscriptions · 30 jours"><TrendChart data={d.series.signups} label="Inscriptions par jour" unit="inscription" /></Card>
        <Card title="Nouvelles annonces · 30 jours"><TrendChart data={d.series.listings} label="Annonces publiées par jour" unit="annonce" /></Card>
        <Card title="Ventes · 30 jours"><TrendChart data={d.series.sales} label="Ventes par jour" unit="vente" /></Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Entonnoir d'activation"><Funnel steps={d.funnel} /></Card>
        <Card title="Quand les étudiants publient-ils ?"><Heatmap cells={d.heatmap} /></Card>
      </div>

      {/* Catégories */}
      <Card title="Performance par catégorie">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <th className="py-2 font-medium">Catégorie</th>
                <th className="py-2 text-right font-medium">Annonces</th>
                <th className="py-2 text-right font-medium">En ligne</th>
                <th className="py-2 text-right font-medium">Vendues</th>
                <th className="py-2 text-right font-medium">Écoulement</th>
                <th className="py-2 text-right font-medium">Prix moyen</th>
                <th className="py-2 text-right font-medium">GMV</th>
                <th className="py-2 text-right font-medium">Vues</th>
                <th className="py-2 text-right font-medium">Contacts</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {d.byCategory.length === 0 && <tr><td colSpan={9} className="py-6 text-center text-muted-foreground">Aucune annonce pour l&apos;instant</td></tr>}
              {d.byCategory.map((c) => (
                <tr key={c.key} className="border-b border-border/60 last:border-0">
                  <td className="py-2.5 font-medium">{categoryLabel(c.key) || c.key}</td>
                  <td className="py-2.5 text-right">{c.count}</td>
                  <td className="py-2.5 text-right">{c.active}</td>
                  <td className="py-2.5 text-right">{c.sold}</td>
                  <td className="py-2.5 text-right">{fmtPct(c.count ? c.sold / c.count : 0)}</td>
                  <td className="py-2.5 text-right">{fmtFcfa(c.avgPrice)}</td>
                  <td className="py-2.5 text-right">{fmtCompactFcfa(c.gmv)}</td>
                  <td className="py-2.5 text-right">{fmtInt(c.views)}</td>
                  <td className="py-2.5 text-right">{fmtInt(c.contacts)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Annonces par lieu"><BarList items={d.byCampus.map((c) => ({ label: campusLabel(c.key) || c.key, value: c.count, hint: `${c.sold} vendue(s)` }))} /></Card>
        <Card title="État des articles"><BarList items={d.byCondition.map((c) => ({ label: conditionLabel(c.key) || c.key, value: c.count }))} /></Card>
        <Card title="Communauté">
          <dl className="grid grid-cols-2 gap-y-3 text-sm">
            <dt className="text-muted-foreground">Avec email UIDT</dt><dd className="text-right font-medium tabular-nums">{fmtPct(users.total ? users.withEmail / users.total : 0)}</dd>
            <dt className="text-muted-foreground">Vendeurs</dt><dd className="text-right font-medium tabular-nums">{d.sellers.total}</dd>
            <dt className="text-muted-foreground">Vendeurs ayant vendu</dt><dd className="text-right font-medium tabular-nums">{d.sellers.withSale}</dd>
            <dt className="text-muted-foreground">Annonces par vendeur</dt><dd className="text-right font-medium tabular-nums">{d.sellers.listingsPerSeller.toFixed(1)}</dd>
            <dt className="text-muted-foreground">Annonces masquées</dt><dd className="text-right font-medium tabular-nums">{listings.hidden}</dd>
            <dt className="text-muted-foreground">Comptes suspendus</dt><dd className="text-right font-medium tabular-nums">{users.banned}</dd>
            <dt className="text-muted-foreground">Administrateurs</dt><dd className="text-right font-medium tabular-nums">{users.admins}</dd>
          </dl>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Annonces les plus vues" action={<Link href="/admin/annonces?tri=vues" className="text-xs font-medium text-muted-foreground hover:text-foreground">Tout voir →</Link>}>
          <ul className="divide-y divide-border">
            {d.topListings.length === 0 && <li className="py-4 text-sm text-muted-foreground">Rien pour l&apos;instant</li>}
            {d.topListings.map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {a.cover ? <img src={imageUrl(a.cover, "thumb")} alt="" className="size-10 rounded-lg object-cover" loading="lazy" /> : <span className="size-10 rounded-lg bg-secondary" />}
                <Link href={`/produit/${a.id}`} className="min-w-0 flex-1 truncate text-sm font-medium hover:underline">{a.titre}</Link>
                <Badge tone={statusTone[a.statut as keyof typeof statusTone] ?? "neutral"}>{a.statut}</Badge>
                <span className="w-24 text-right text-xs tabular-nums text-muted-foreground">{fmtInt(a.views)} vues · {a.contacts}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Meilleurs vendeurs" action={<Link href="/admin/utilisateurs?tri=ventes" className="text-xs font-medium text-muted-foreground hover:text-foreground">Tout voir →</Link>}>
          <ul className="divide-y divide-border">
            {d.topSellers.length === 0 && <li className="py-4 text-sm text-muted-foreground">Aucune vente pour l&apos;instant</li>}
            {d.topSellers.map((s, i) => (
              <li key={s.id} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="w-5 text-xs text-muted-foreground">{i + 1}</span>
                <Link href={`/admin/utilisateurs/${s.id}`} className="min-w-0 flex-1 truncate font-medium hover:underline">{s.nom}<span className="ml-2 font-normal text-muted-foreground">{s.email}</span></Link>
                <span className="tabular-nums">{s.ventes} vente{s.ventes > 1 ? "s" : ""}</span>
                <span className="w-28 text-right tabular-nums text-muted-foreground">{fmtCompactFcfa(s.gmv)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Dernières inscriptions">
          <ul className="divide-y divide-border text-sm">
            {d.recentUsers.map((u) => (
              <li key={u.id} className="flex items-center gap-3 py-2.5">
                <Link href={`/admin/utilisateurs/${u.id}`} className="min-w-0 flex-1 truncate font-medium hover:underline">{u.nom}<span className="ml-2 font-normal text-muted-foreground">{u.email}</span></Link>
                {u.role === "admin" && <Badge tone="dark">admin</Badge>}
                <span className="text-xs text-muted-foreground">{fmtDateTime(u.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Dernières annonces">
          <ul className="divide-y divide-border text-sm">
            {d.recentListings.map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-2.5">
                <Link href={`/produit/${a.id}`} className="min-w-0 flex-1 truncate font-medium hover:underline">{a.titre}<span className="ml-2 font-normal text-muted-foreground">{a.vendeur}</span></Link>
                <span className="tabular-nums">{fmtFcfa(a.prix)}</span>
                <span className="text-xs text-muted-foreground">{fmtDateTime(a.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Flag } from "lucide-react";
import { ListingActions } from "@/components/admin/actions";
import AdminFilters, { FilterSearch, FilterSelect } from "@/components/admin/Filters";
import Pager from "@/components/admin/Pager";
import { Badge, PageTitle } from "@/components/admin/ui";
import { imageUrl } from "@/lib/api";
import { CATEGORIES, campusLabel, categoryLabel } from "@/lib/constants";
import { fmtDate, fmtFcfa, fmtInt } from "@/lib/format";
import { adminListings } from "@/lib/server/adminQueries";

export const metadata: Metadata = { title: "Annonces" };
export const dynamic = "force-dynamic";

type SP = { q?: string; statut?: string; categorie?: string; vue?: string; tri?: string; page?: string };
const tone = { disponible: "green", reserve: "amber", vendu: "dark" } as const;

export default async function AdminAnnonces({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const data = await adminListings(sp);
  return (
    <div>
      <PageTitle title="Annonces" subtitle={`${fmtInt(data.total)} annonce${data.total > 1 ? "s" : ""} correspondant aux filtres`} />
      <AdminFilters action="/admin/annonces">
        <FilterSearch value={sp.q} placeholder="Titre ou description…" />
        <FilterSelect name="statut" label="Statut" value={sp.statut} options={[["", "Tous"], ["disponible", "Disponible"], ["reserve", "Réservée"], ["vendu", "Vendue"]]} />
        <FilterSelect name="categorie" label="Catégorie" value={sp.categorie} options={[["", "Toutes"], ...CATEGORIES.map((c) => [c.value, c.label] as [string, string])]} />
        <FilterSelect name="vue" label="Visibilité" value={sp.vue} options={[["", "Toutes"], ["masquees", "Masquées uniquement"]]} />
        <FilterSelect name="tri" label="Trier par" value={sp.tri} options={[["recent", "Plus récentes"], ["ancien", "Plus anciennes"], ["prix", "Prix"], ["vues", "Vues"], ["contacts", "Contacts"]]} />
      </AdminFilters>

      <div className="overflow-x-auto rounded-2xl border border-border bg-background">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-secondary/60 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 font-medium">Annonce</th>
              <th className="px-3 py-2.5 font-medium">Vendeur</th>
              <th className="px-3 py-2.5 text-right font-medium">Prix</th>
              <th className="px-3 py-2.5 font-medium">Statut</th>
              <th className="px-3 py-2.5 text-right font-medium">Vues</th>
              <th className="px-3 py-2.5 text-right font-medium">Contacts</th>
              <th className="px-3 py-2.5 font-medium">Publiée</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.rows.length === 0 && <tr><td colSpan={8} className="px-4 py-10 text-center text-muted-foreground">Aucune annonce</td></tr>}
            {data.rows.map((a) => (
              <tr key={a.id} className={a.hidden ? "bg-red-50/40" : ""}>
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {a.cover ? <img src={imageUrl(a.cover, "thumb")} alt="" className="size-11 shrink-0 rounded-lg object-cover" loading="lazy" /> : <span className="size-11 rounded-lg bg-secondary" />}
                    <div className="min-w-0">
                      <Link href={`/produit/${a.id}`} target="_blank" className="block max-w-[280px] truncate font-medium hover:underline">{a.titre}</Link>
                      <span className="text-xs text-muted-foreground">{categoryLabel(a.categorie)} · {campusLabel(a.localisation)}</span>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2.5"><Link href={`/admin/utilisateurs/${a.ownerId}`} className="hover:underline">{a.vendeur}</Link></td>
                <td className="px-3 py-2.5 text-right tabular-nums">{fmtFcfa(a.prix)}</td>
                <td className="px-3 py-2.5">
                  <div className="flex flex-wrap gap-1">
                    <Badge tone={tone[a.statut as keyof typeof tone] ?? "neutral"}>{a.statut}</Badge>
                    {a.hidden && <Badge tone="red">masquée</Badge>}
                    {a.reports > 0 && <Badge tone="red"><Flag className="mr-1 size-3" />{a.reports}</Badge>}
                  </div>
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">{fmtInt(a.views)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{fmtInt(a.contacts)}</td>
                <td className="px-3 py-2.5 text-muted-foreground">{fmtDate(a.createdAt)}</td>
                <td className="px-3 py-2.5 text-right"><ListingActions id={a.id} hidden={a.hidden} statut={a.statut} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={data.page} pages={data.pages} params={sp} base="/admin/annonces" />
    </div>
  );
}

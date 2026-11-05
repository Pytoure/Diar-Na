import type { Metadata } from "next";
import Link from "next/link";
import { ReportActions } from "@/components/admin/actions";
import { Badge, PageTitle } from "@/components/admin/ui";
import { imageUrl } from "@/lib/api";
import { fmtDateTime, fmtFcfa } from "@/lib/format";
import { adminReportCounts, adminReports } from "@/lib/server/adminQueries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Signalements" };
export const dynamic = "force-dynamic";

const REASONS: Record<string, string> = { arnaque: "Arnaque ou fraude", interdit: "Article interdit", inapproprie: "Contenu inapproprié", doublon: "Doublon ou spam", autre: "Autre" };
const TABS = [["ouvert", "En attente"], ["traite", "Traités"], ["rejete", "Rejetés"]] as const;

export default async function AdminSignalements({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  const { statut = "ouvert" } = await searchParams;
  const [rows, counts] = await Promise.all([adminReports(statut), adminReportCounts()]);
  return (
    <div>
      <PageTitle title="Signalements" subtitle="Une annonce signalée par 3 étudiants est masquée automatiquement en attendant ta décision." />
      <div className="mb-4 inline-flex rounded-full bg-background p-1 shadow-sm">
        {TABS.map(([k, l]) => (
          <Link key={k} href={`/admin/signalements?statut=${k}`} className={cn("rounded-full px-4 py-1.5 text-sm font-medium", statut === k ? "bg-foreground text-background" : "text-muted-foreground")}>
            {l} ({counts[k] ?? 0})
          </Link>
        ))}
      </div>
      <div className="space-y-3">
        {rows.length === 0 && <p className="rounded-2xl border border-dashed border-border bg-background px-4 py-12 text-center text-muted-foreground">Rien à traiter 🎉</p>}
        {rows.map((r) => (
          <article key={r.id} className="flex flex-col gap-4 rounded-2xl border border-border bg-background p-4 md:flex-row md:items-center">
            {r.annonce ? (
              <div className="flex min-w-0 flex-1 items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {r.annonce.cover ? <img src={imageUrl(r.annonce.cover, "thumb")} alt="" className="size-16 shrink-0 rounded-xl object-cover" /> : <span className="size-16 rounded-xl bg-secondary" />}
                <div className="min-w-0">
                  <Link href={`/produit/${r.annonce.id}`} target="_blank" className="block truncate font-semibold hover:underline">{r.annonce.titre}</Link>
                  <p className="text-sm text-muted-foreground">{fmtFcfa(r.annonce.prix)} · par <Link href={`/admin/utilisateurs/${r.annonce.ownerId}`} className="underline-offset-2 hover:underline">{r.annonce.vendeur}</Link></p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge tone="red">{REASONS[r.reason] ?? r.reason}</Badge>
                    {r.openOnListing > 1 && <Badge tone="amber">{r.openOnListing} signalements ouverts</Badge>}
                    {r.annonce.hidden && <Badge tone="dark">masquée</Badge>}
                  </div>
                </div>
              </div>
            ) : <p className="flex-1 text-sm text-muted-foreground">Annonce supprimée</p>}
            <div className="text-sm md:w-64">
              {r.details && <p className="mb-1 italic">« {r.details} »</p>}
              <p className="text-xs text-muted-foreground">Par {r.reporter ? <Link href={`/admin/utilisateurs/${r.reporter.id}`} className="hover:underline">{r.reporter.nom}</Link> : "compte supprimé"} · {fmtDateTime(r.createdAt)}</p>
            </div>
            {statut === "ouvert" && <ReportActions id={r.id} />}
          </article>
        ))}
      </div>
    </div>
  );
}

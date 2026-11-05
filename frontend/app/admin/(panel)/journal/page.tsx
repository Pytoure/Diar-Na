import type { Metadata } from "next";
import Link from "next/link";
import Pager from "@/components/admin/Pager";
import { PageTitle } from "@/components/admin/ui";
import { fmtDateTime, fmtInt } from "@/lib/format";
import { adminLogs } from "@/lib/server/adminQueries";

export const metadata: Metadata = { title: "Journal" };
export const dynamic = "force-dynamic";

const targetLink = (type: string, id: string) => (type === "user" ? `/admin/utilisateurs/${id}` : type === "annonce" ? `/produit/${id}` : null);

export default async function AdminJournal({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const sp = await searchParams;
  const data = await adminLogs(sp.page);
  return (
    <div>
      <PageTitle title="Journal d'audit" subtitle={`${fmtInt(data.total)} action${data.total > 1 ? "s" : ""} d'administration enregistrée${data.total > 1 ? "s" : ""}`} />
      <div className="overflow-x-auto rounded-2xl border border-border bg-background">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-secondary/60 text-left text-xs text-muted-foreground">
            <tr><th className="px-4 py-2.5 font-medium">Date</th><th className="px-3 py-2.5 font-medium">Admin</th><th className="px-3 py-2.5 font-medium">Action</th><th className="px-3 py-2.5 font-medium">Cible</th><th className="px-3 py-2.5 font-medium">Détails</th><th className="px-3 py-2.5 font-medium">IP</th></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.rows.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">Aucune action pour l&apos;instant</td></tr>}
            {data.rows.map((l) => {
              const href = targetLink(l.targetType, l.targetId);
              return (
                <tr key={l.id}>
                  <td className="whitespace-nowrap px-4 py-2.5 text-muted-foreground">{fmtDateTime(l.createdAt)}</td>
                  <td className="px-3 py-2.5">{l.actor}</td>
                  <td className="px-3 py-2.5 font-medium">{l.action}</td>
                  <td className="px-3 py-2.5">{href ? <Link href={href} className="text-muted-foreground hover:underline">{l.targetType} …{l.targetId.slice(-6)}</Link> : "—"}</td>
                  <td className="max-w-[280px] truncate px-3 py-2.5 text-muted-foreground">{l.details}</td>
                  <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{l.ip}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pager page={data.page} pages={data.pages} params={sp} base="/admin/journal" />
    </div>
  );
}

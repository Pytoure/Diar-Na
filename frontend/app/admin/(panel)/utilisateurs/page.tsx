import type { Metadata } from "next";
import Link from "next/link";
import { CreateUserButton, UserActions } from "@/components/admin/actions";
import AdminFilters, { FilterSearch, FilterSelect } from "@/components/admin/Filters";
import Pager from "@/components/admin/Pager";
import { Badge, PageTitle } from "@/components/admin/ui";
import { fmtCompactFcfa, fmtDate, fmtDateTime, fmtInt } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { isSuperAdmin } from "@/lib/server/admin";
import { adminUsers } from "@/lib/server/adminQueries";
import { currentUser } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Utilisateurs" };
export const dynamic = "force-dynamic";

type SP = { q?: string; role?: string; statut?: string; tri?: string; page?: string };

export default async function AdminUtilisateurs({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const [data, me] = await Promise.all([adminUsers(sp), currentUser()]);
  return (
    <div>
      <PageTitle title="Utilisateurs" subtitle={`${fmtInt(data.total)} compte${data.total > 1 ? "s" : ""}`} action={<CreateUserButton />} />
      <AdminFilters action="/admin/utilisateurs">
        <FilterSearch value={sp.q} placeholder="Nom, email ou téléphone…" />
        <FilterSelect name="role" label="Rôle" value={sp.role} options={[["", "Tous"], ["user", "Étudiants"], ["admin", "Administrateurs"]]} />
        <FilterSelect name="statut" label="Statut" value={sp.statut} options={[["", "Tous"], ["suspendus", "Suspendus"], ["sans-email", "Sans email UIDT"]]} />
        <FilterSelect name="tri" label="Trier par" value={sp.tri} options={[["recent", "Inscription récente"], ["ancien", "Inscription ancienne"], ["annonces", "Nb d'annonces"], ["ventes", "Nb de ventes"], ["connexion", "Dernière connexion"]]} />
      </AdminFilters>

      <div className="overflow-x-auto rounded-2xl border border-border bg-background">
        <table className="w-full min-w-[960px] text-sm">
          <thead className="bg-secondary/60 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 font-medium">Utilisateur</th>
              <th className="px-3 py-2.5 font-medium">Téléphone</th>
              <th className="px-3 py-2.5 font-medium">Rôle / statut</th>
              <th className="px-3 py-2.5 text-right font-medium">Annonces</th>
              <th className="px-3 py-2.5 text-right font-medium">Ventes</th>
              <th className="px-3 py-2.5 text-right font-medium">GMV</th>
              <th className="px-3 py-2.5 font-medium">Inscrit</th>
              <th className="px-3 py-2.5 font-medium">Dernière connexion</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.rows.length === 0 && <tr><td colSpan={9} className="px-4 py-10 text-center text-muted-foreground">Aucun utilisateur</td></tr>}
            {data.rows.map((u) => {
              const sup = isSuperAdmin(u.email);
              return (
                <tr key={u.id} className={u.status === "banned" ? "bg-red-50/40" : ""}>
                  <td className="px-4 py-2.5">
                    <Link href={`/admin/utilisateurs/${u.id}`} className="font-medium hover:underline">{u.nom}</Link>
                    <span className="block text-xs text-muted-foreground">{u.email || "— pas d'email UIDT"}</span>
                  </td>
                  <td className="px-3 py-2.5 tabular-nums text-muted-foreground">{u.tel ? formatPhone(u.tel) : "—"}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {u.role === "admin" ? <Badge tone="dark">{sup ? "super-admin" : "admin"}</Badge> : <Badge>étudiant</Badge>}
                      {u.status === "banned" && <Badge tone="red">suspendu</Badge>}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{u.annonces}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{u.ventes}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{fmtCompactFcfa(u.gmv)}</td>
                  <td className="px-3 py-2.5 text-muted-foreground">{fmtDate(u.createdAt)}</td>
                  <td className="px-3 py-2.5 text-muted-foreground">{u.lastLoginAt ? fmtDateTime(u.lastLoginAt) : "—"}</td>
                  <td className="px-3 py-2.5 text-right"><UserActions id={u.id} role={u.role} status={u.status} protectedAccount={sup} self={u.id === me?.id} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pager page={data.page} pages={data.pages} params={sp} base="/admin/utilisateurs" />
    </div>
  );
}

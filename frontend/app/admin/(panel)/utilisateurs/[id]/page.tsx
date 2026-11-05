import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { ListingActions, UserActions, UserEditForm } from "@/components/admin/actions";
import { Badge, Card, Kpi, PageTitle } from "@/components/admin/ui";
import { imageUrl } from "@/lib/api";
import { fmtCompactFcfa, fmtDate, fmtDateTime, fmtFcfa, fmtInt, fmtPct } from "@/lib/format";
import { isSuperAdmin } from "@/lib/server/admin";
import { adminUser } from "@/lib/server/adminQueries";
import { currentUser } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Fiche utilisateur" };
export const dynamic = "force-dynamic";

export default async function AdminUserDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [u, me] = await Promise.all([adminUser(id), currentUser()]);
  if (!u) notFound();
  const sup = isSuperAdmin(u.email);
  return (
    <div className="space-y-6">
      <Link href="/admin/utilisateurs" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ChevronLeft className="size-4" /> Utilisateurs</Link>
      <PageTitle
        title={u.nom}
        subtitle={`Inscrit le ${fmtDate(u.createdAt)} · dernière connexion ${u.lastLoginAt ? fmtDateTime(u.lastLoginAt) : "jamais"}`}
        action={
          <div className="flex items-center gap-2">
            {u.role === "admin" ? <Badge tone="dark">{sup ? "super-admin" : "admin"}</Badge> : <Badge>étudiant</Badge>}
            {u.status === "banned" && <Badge tone="red">suspendu</Badge>}
            <UserActions id={u.id} role={u.role} status={u.status} protectedAccount={sup} self={u.id === me?.id} />
          </div>
        }
      />
      {u.status === "banned" && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-900">Compte suspendu{u.banReason ? ` : ${u.banReason}` : ""}. Ses annonces sont masquées.</p>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label="Annonces" value={fmtInt(u.stats.annonces)} />
        <Kpi label="Ventes" value={fmtInt(u.stats.ventes)} hint={u.stats.annonces ? `${fmtPct(u.stats.ventes / u.stats.annonces)} écoulées` : undefined} />
        <Kpi label="GMV" value={fmtCompactFcfa(u.stats.gmv)} />
        <Kpi label="Vues reçues" value={fmtInt(u.stats.vues)} />
        <Kpi label="Contacts reçus" value={fmtInt(u.stats.contacts)} hint={`${u.reportsMade} signalement(s) émis`} />
      </div>

      <Card title="Profil">
        <UserEditForm id={u.id} nom={u.nom} email={u.email} tel={u.tel} disabled={sup && u.id !== me?.id} />
      </Card>

      <Card title={`Annonces (${u.listings.length})`}>
        <ul className="divide-y divide-border">
          {u.listings.length === 0 && <li className="py-4 text-sm text-muted-foreground">Aucune annonce</li>}
          {u.listings.map((a) => (
            <li key={a.id} className="flex items-center gap-3 py-2.5 text-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {a.cover ? <img src={imageUrl(a.cover, "thumb")} alt="" className="size-10 rounded-lg object-cover" loading="lazy" /> : <span className="size-10 rounded-lg bg-secondary" />}
              <Link href={`/produit/${a.id}`} target="_blank" className="min-w-0 flex-1 truncate font-medium hover:underline">{a.titre}</Link>
              <Badge tone={a.statut === "vendu" ? "dark" : a.statut === "reserve" ? "amber" : "green"}>{a.statut}</Badge>
              {a.hidden && <Badge tone="red">masquée</Badge>}
              <span className="w-28 text-right tabular-nums">{fmtFcfa(a.prix)}</span>
              <span className="hidden w-28 text-right text-xs text-muted-foreground sm:block">{a.views} vues · {a.contacts}</span>
              <ListingActions id={a.id} hidden={a.hidden} statut={a.statut} />
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

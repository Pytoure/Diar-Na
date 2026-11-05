import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, Heart, LifeBuoy, Package, Plus } from "lucide-react";
import AccountActions from "@/components/account/AccountActions";
import { formatPhone } from "@/lib/phone";
import { currentUser } from "@/lib/server/auth";
import { listMine } from "@/lib/server/listings";

export const metadata: Metadata = { title: "Mon compte" };
export const dynamic = "force-dynamic";

export default async function MonCompte() {
  const user = await currentUser();
  if (!user) redirect("/connexion?next=/mon-compte");
  const mine = await listMine(user.id);
  const online = mine.filter((m) => m.statut !== "vendu").length;
  const sold = mine.length - online;
  const links = [
    { href: "/mes-annonces", label: "Mes annonces", icon: Package },
    { href: "/ajouter-annonce", label: "Vendre un article", icon: Plus },
    { href: "/mes-favoris", label: "Mes favoris", icon: Heart },
    { href: "/aide", label: "Aide & sécurité", icon: LifeBuoy },
  ];
  return (
    <div className="mx-auto max-w-lg">
      <div className="flex items-center gap-4">
        <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-2xl font-bold text-primary">{user.nom.charAt(0).toUpperCase()}</span>
        <div>
          <h1 className="text-xl font-bold tracking-tight">{user.nom}</h1>
          <p className="text-sm text-muted-foreground">{formatPhone(user.tel)}</p>
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border p-4"><p className="tabular text-2xl font-bold">{online}</p><p className="text-sm text-muted-foreground">en ligne</p></div>
        <div className="rounded-2xl border border-border p-4"><p className="tabular text-2xl font-bold">{sold}</p><p className="text-sm text-muted-foreground">vendue{sold > 1 ? "s" : ""}</p></div>
      </div>
      <nav className="mt-6 divide-y divide-border overflow-hidden rounded-2xl border border-border">
        {links.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-secondary">
            <Icon className="size-5 text-muted-foreground" /> <span className="flex-1 font-medium">{label}</span> <ChevronRight className="size-4 text-muted-foreground" />
          </Link>
        ))}
      </nav>
      <AccountActions />
    </div>
  );
}

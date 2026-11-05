"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flag, LayoutDashboard, LogOut, Package, ScrollText, Store, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/admin", label: "Vue d'ensemble", icon: LayoutDashboard },
  { href: "/admin/annonces", label: "Annonces", icon: Package },
  { href: "/admin/utilisateurs", label: "Utilisateurs", icon: Users },
  { href: "/admin/signalements", label: "Signalements", icon: Flag, badge: true },
  { href: "/admin/journal", label: "Journal", icon: ScrollText },
];

export default function AdminNav({ openReports, nom }: { openReports: number; nom: string }) {
  const path = usePathname();
  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    // Rechargement complet : plus aucune donnée admin en mémoire.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/admin/connexion");
  };
  return (
    <>
      <nav className="flex gap-1 overflow-x-auto md:flex-col" aria-label="Administration">
        {LINKS.map(({ href, label, icon: Icon, badge }) => {
          const active = href === "/admin" ? path === "/admin" : path.startsWith(href);
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn("flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition", active ? "bg-foreground text-background" : "text-muted-foreground hover:bg-secondary hover:text-foreground")}>
              <Icon className="size-4" /> {label}
              {badge && openReports > 0 && <span className="ml-auto rounded-full bg-red-600 px-1.5 text-[11px] font-semibold text-white">{openReports}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto hidden space-y-1 border-t border-border pt-4 md:block">
        <p className="px-3 text-xs text-muted-foreground">Connecté : <span className="font-medium text-foreground">{nom}</span></p>
        <Link href="/" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"><Store className="size-4" /> Voir le site</Link>
        <button onClick={logout} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"><LogOut className="size-4" /> Se déconnecter</button>
      </div>
    </>
  );
}

"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, House, Package, Plus, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

// Barre d'onglets mobile (comme les apps natives) : tout est à portée de pouce.
export default function TabBar({ loggedIn }: { loggedIn: boolean }) {
  const pathname = usePathname();
  const tabs = [
    { href: "/", label: "Accueil", icon: House },
    { href: "/mes-favoris", label: "Favoris", icon: Heart },
    { href: "/ajouter-annonce", label: "Vendre", icon: Plus, primary: true },
    { href: "/mes-annonces", label: "Annonces", icon: Package },
    { href: loggedIn ? "/mon-compte" : "/connexion", label: loggedIn ? "Compte" : "Connexion", icon: UserRound },
  ];
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/90 backdrop-blur-xl md:hidden" aria-label="Navigation">
      <ul className="mx-auto grid h-16 max-w-md grid-cols-5">
        {tabs.map(({ href, label, icon: Icon, primary }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} className="flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium" aria-current={active ? "page" : undefined}>
                {primary ? (
                  <span className="-mt-1 flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25 transition active:scale-95">
                    <Icon className="size-6" strokeWidth={2.5} />
                  </span>
                ) : (
                  <>
                    <Icon className={cn("size-[22px] transition", active ? "text-foreground" : "text-muted-foreground")} strokeWidth={active ? 2.4 : 1.9} fill={active && Icon === Heart ? "currentColor" : "none"} />
                    <span className={active ? "text-foreground" : "text-muted-foreground"}>{label}</span>
                  </>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

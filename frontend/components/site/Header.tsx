import Image from "next/image";
import Link from "next/link";
import { Heart, Plus, ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SessionUser } from "@/lib/server/auth";
import SearchBox from "./SearchBox";

export default function Header({ user }: { user: SessionUser | null }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 md:gap-6">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Diar na, accueil">
          <Image src="/logo.png" alt="" width={36} height={36} priority className="size-9" />
          <span className="text-lg font-bold tracking-tight">
            Diar <span className="text-primary">na</span>
          </span>
        </Link>

        <div className="hidden flex-1 md:block">
          <SearchBox />
        </div>

        <nav className="ml-auto flex items-center gap-1 md:gap-2" aria-label="Navigation principale">
          <Button asChild variant="ghost" size="sm" className="hidden md:inline-flex">
            <Link href="/mes-favoris"><Heart /> Favoris</Link>
          </Button>
          {user && (
            <Button asChild variant="ghost" size="sm" className="hidden md:inline-flex">
              <Link href="/mes-annonces">Mes annonces</Link>
            </Button>
          )}
          {user?.role === "admin" && (
            <Button asChild variant="outline" size="sm">
              <Link href="/admin" aria-label="Administration"><ShieldCheck /> <span className="hidden sm:inline">Admin</span></Link>
            </Button>
          )}
          <Button asChild size="sm" className="hidden md:inline-flex">
            <Link href="/ajouter-annonce"><Plus /> Vendre</Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className="md:ml-1">
            <Link href={user ? "/mon-compte" : "/connexion"} aria-label={user ? "Mon compte" : "Se connecter"}>
              <span className="flex size-8 items-center justify-center rounded-full bg-secondary text-sm font-semibold">
                {user ? user.nom.trim().charAt(0).toUpperCase() : <UserRound className="size-4" />}
              </span>
              <span className="hidden lg:inline">{user ? user.nom.split(" ")[0] : "Se connecter"}</span>
            </Link>
          </Button>
        </nav>
      </div>
      <div className="px-4 pb-3 md:hidden">
        <SearchBox />
      </div>
    </header>
  );
}

"use client";
import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";

// Recherche instantanée : l'URL est mise à jour (partageable), la page se rafraîchit sans rechargement.
export default function SearchBox() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = params.get("q") ?? "";
  const [value, setValue] = useState(current);
  const [pending, startTransition] = useTransition();

  // L'URL a changé ailleurs (filtre, retour arrière) : on resynchronise le champ.
  const [synced, setSynced] = useState(current);
  if (synced !== current) {
    setSynced(current);
    setValue(current);
  }

  useEffect(() => {
    if (value.trim() === current) return;
    const timer = setTimeout(() => {
      const next = new URLSearchParams(pathname === "/" ? params : undefined);
      if (value.trim()) next.set("q", value.trim());
      else next.delete("q");
      startTransition(() => router.replace(`/${next.size ? `?${next}` : ""}`, { scroll: false }));
    }, 300);
    return () => clearTimeout(timer);
  }, [value, current, params, pathname, router]);

  return (
    <form role="search" onSubmit={(e) => e.preventDefault()} className="relative w-full max-w-xl">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Rechercher un livre, un téléphone, un matelas…"
        aria-label="Rechercher une annonce"
        maxLength={60}
        className="h-11 w-full rounded-full border border-input bg-secondary/60 pl-10 pr-10 text-[15px] outline-none transition placeholder:text-muted-foreground focus:border-ring focus:bg-background focus:ring-4 focus:ring-ring/15 [&::-webkit-search-cancel-button]:hidden"
      />
      {pending ? (
        <Loader2 className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
      ) : value ? (
        <button type="button" onClick={() => setValue("")} className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary" aria-label="Effacer la recherche">
          <X className="size-4" />
        </button>
      ) : null}
    </form>
  );
}

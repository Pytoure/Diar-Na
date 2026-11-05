"use client";
import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CAMPUS_LOCATIONS, CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";

const chip = (active: boolean) =>
  cn(
    "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition active:scale-95",
    active ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:bg-secondary"
  );

// Filtres dans l'URL : partageables, et le bouton « retour » du téléphone les annule naturellement.
export default function Filters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const categorie = params.get("categorie");
  const lieu = params.get("localisation");

  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value && next.get(key) !== value) next.set(key, value);
    else next.delete(key);
    startTransition(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  };

  return (
    <div className={cn("space-y-3 transition-opacity", pending && "opacity-60")} aria-busy={pending}>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Catégories">
        <button className={chip(!categorie)} onClick={() => set("categorie", null)} aria-pressed={!categorie}>Tout</button>
        {CATEGORIES.map((c) => (
          <button key={c.value} className={chip(categorie === c.value)} onClick={() => set("categorie", c.value)} aria-pressed={categorie === c.value}>
            <span aria-hidden="true">{c.emoji}</span> {c.label}
          </button>
        ))}
      </div>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Lieu">
        {CAMPUS_LOCATIONS.map((c) => (
          <button key={c.value} className={cn(chip(lieu === c.value), "h-8 text-[13px]")} onClick={() => set("localisation", c.value)} aria-pressed={lieu === c.value}>
            📍 {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}

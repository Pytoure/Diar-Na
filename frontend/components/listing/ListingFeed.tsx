"use client";
import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import type { ListingCard as Card } from "@/lib/server/listings";
import ListingCard, { gridClass } from "./ListingCard";

type Page = { items: Card[]; nextCursor: string | null };

// Défilement infini : la page suivante est chargée avant d'atteindre le bas de la liste.
export default function ListingFeed({ initial, query }: { initial: Page; query: string }) {
  const [items, setItems] = useState(initial.items);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);

  // Nouvelle recherche ou nouveau filtre : on repart des résultats fournis par le serveur.
  const [source, setSource] = useState(initial);
  if (source !== initial) {
    setSource(initial);
    setItems(initial.items);
    setCursor(initial.nextCursor);
    setError(false);
  }

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !cursor) return;
    const io = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting || loading) return;
        setLoading(true);
        try {
          const params = new URLSearchParams(query);
          params.set("cursor", cursor);
          const page = await api<Page>(`/api/annonces?${params}`);
          setItems((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            return [...prev, ...page.items.filter((p) => !seen.has(p.id))];
          });
          setCursor(page.nextCursor);
          setError(false);
        } catch {
          setError(true);
        } finally {
          setLoading(false);
        }
      },
      { rootMargin: "800px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [cursor, loading, query]);

  return (
    <>
      <div className={gridClass}>
        {items.map((item, i) => (
          <ListingCard key={item.id} item={item} priority={i < 4} />
        ))}
      </div>
      <div ref={sentinel} className="flex h-20 items-center justify-center text-sm text-muted-foreground">
        {loading && <Loader2 className="size-5 animate-spin" aria-label="Chargement" />}
        {error && !loading && <span>Impossible de charger la suite. Fais défiler pour réessayer.</span>}
        {!cursor && items.length > 8 && <span>Tu as tout vu ✨</span>}
      </div>
    </>
  );
}

"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import ListingCard, { ListingCardSkeleton, gridClass } from "@/components/listing/ListingCard";
import { api } from "@/lib/api";
import { useFavorites } from "@/lib/favorites";
import type { ListingCard as Card } from "@/lib/server/listings";

// Les favoris sont des identifiants ; les annonces sont rechargées à jour (prix, vendu, supprimée).
export default function Favorites() {
  const { ids, remove } = useFavorites();
  const [items, setItems] = useState<Card[] | null>(null);
  const key = ids.join(",");

  useEffect(() => {
    if (!key) return;
    let alive = true;
    api<{ items: Card[] }>(`/api/annonces?ids=${key}`)
      .then((res) => {
        if (!alive) return;
        setItems(res.items);
        // Annonces supprimées entre-temps : on nettoie la liste.
        const found = new Set(res.items.map((i) => i.id));
        key.split(",").filter((id) => !found.has(id)).forEach(remove);
      })
      .catch(() => alive && setItems((prev) => prev ?? []));
    return () => {
      alive = false;
    };
  }, [key, remove]);

  const shown = !key ? [] : items?.filter((i) => ids.includes(i.id));
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Mes favoris</h1>
      <p className="mt-1 text-muted-foreground">Enregistrés sur cet appareil.</p>
      {shown === undefined ? (
        <div className={`${gridClass} mt-6`}>{Array.from({ length: 4 }, (_, i) => <ListingCardSkeleton key={i} />)}</div>
      ) : shown.length ? (
        <div className={`${gridClass} mt-6`}>{shown.map((item) => <ListingCard key={item.id} item={item} />)}</div>
      ) : (
        <div className="mt-6 flex flex-col items-center rounded-3xl border border-dashed border-border px-6 py-16 text-center">
          <Heart className="size-10 text-muted-foreground" strokeWidth={1.5} />
          <p className="mt-4 font-semibold">Aucun favori pour l&apos;instant</p>
          <p className="mt-1 text-sm text-muted-foreground">Touche le cœur d&apos;une annonce pour la retrouver ici.</p>
          <Button asChild className="mt-5"><Link href="/">Parcourir les annonces</Link></Button>
        </div>
      )}
    </div>
  );
}

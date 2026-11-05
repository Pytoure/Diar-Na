import Link from "next/link";
import { MapPin } from "lucide-react";
import { campusLabel, conditionLabel, formatPrice } from "@/lib/constants";
import { imageUrl } from "@/lib/api";
import type { ListingCard as Card } from "@/lib/server/listings";
import FavoriteButton from "./FavoriteButton";

export default function ListingCard({ item, priority = false }: { item: Card; priority?: boolean }) {
  const sold = item.statut === "vendu";
  return (
    <article className="group relative">
      <Link href={`/produit/${item.id}`} className="block rounded-2xl outline-offset-4">
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-secondary">
          {item.cover && (
            // eslint-disable-next-line @next/next/no-img-element -- photos servies par notre API, déjà optimisées (WebP, vignette)
            <img
              src={imageUrl(item.cover, "thumb")}
              alt={item.titre}
              width={480}
              height={600}
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : "auto"}
              decoding="async"
              className={`size-full object-cover transition duration-500 group-hover:scale-[1.03] ${sold ? "grayscale" : ""}`}
            />
          )}
          {item.statut !== "disponible" && (
            <span className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-xs font-semibold ${sold ? "bg-foreground text-background" : "bg-amber-400 text-amber-950"}`}>
              {sold ? "Vendu" : "Réservé"}
            </span>
          )}
          {item.photos > 1 && (
            <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur">
              1/{item.photos}
            </span>
          )}
        </div>
        <div className="px-0.5 pt-2.5">
          <p className="tabular text-[15px] font-bold">{formatPrice(item.prix)}</p>
          <h3 className="mt-0.5 line-clamp-1 text-sm text-foreground/90">{item.titre}</h3>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="size-3 shrink-0" />
            <span className="truncate">{campusLabel(item.localisation)} · {conditionLabel(item.etat)}</span>
          </p>
        </div>
      </Link>
      <FavoriteButton id={item.id} className="absolute right-2.5 top-2.5" />
    </article>
  );
}

export function ListingCardSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="aspect-[4/5] animate-pulse rounded-2xl bg-secondary" />
      <div className="mt-3 h-4 w-20 animate-pulse rounded bg-secondary" />
      <div className="mt-2 h-3.5 w-32 animate-pulse rounded bg-secondary" />
    </div>
  );
}

export const gridClass = "grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4";

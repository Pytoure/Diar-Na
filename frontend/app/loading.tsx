import { ListingCardSkeleton, gridClass } from "@/components/listing/ListingCard";

export default function Loading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Chargement">
      <div className="h-28 animate-pulse rounded-3xl bg-secondary" />
      <div className={gridClass}>
        {Array.from({ length: 8 }, (_, i) => <ListingCardSkeleton key={i} />)}
      </div>
    </div>
  );
}

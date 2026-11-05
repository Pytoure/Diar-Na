export default function Loading() {
  return (
    <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-[1.25fr_1fr] md:gap-10" aria-busy="true">
      <div className="aspect-square animate-pulse rounded-3xl bg-secondary md:aspect-[4/3]" />
      <div className="space-y-4">
        <div className="h-8 w-3/4 animate-pulse rounded-lg bg-secondary" />
        <div className="h-9 w-40 animate-pulse rounded-lg bg-secondary" />
        <div className="h-12 animate-pulse rounded-xl bg-secondary" />
        <div className="h-24 animate-pulse rounded-2xl bg-secondary" />
      </div>
    </div>
  );
}

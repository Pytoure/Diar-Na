import Link from "next/link";

/** Pagination qui conserve les filtres de l'URL. */
export default function Pager({ page, pages, params, base }: { page: number; pages: number; params: Record<string, string | undefined>; base: string }) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams(Object.entries({ ...params, page: String(p) }).filter(([, v]) => v) as [string, string][]);
    return `${base}?${sp}`;
  };
  return (
    <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
      <span className="text-muted-foreground">Page {page} sur {pages}</span>
      <div className="flex gap-2">
        {page > 1 && <Link href={href(page - 1)} className="rounded-lg border border-border px-3 py-1.5 hover:bg-secondary">← Précédente</Link>}
        {page < pages && <Link href={href(page + 1)} className="rounded-lg border border-border px-3 py-1.5 hover:bg-secondary">Suivante →</Link>}
      </div>
    </nav>
  );
}

import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import Filters from "@/components/listing/Filters";
import ListingFeed from "@/components/listing/ListingFeed";
import { categoryLabel, campusLabel } from "@/lib/constants";
import { listListings } from "@/lib/server/listings";
import { listQuerySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Home({ searchParams }: Props) {
  const raw = await searchParams;
  const flat = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const { q, categorie, localisation } = listQuerySchema.parse(flat);
  const initial = await listListings({ q, categorie, localisation });
  const query = new URLSearchParams(Object.entries({ q, categorie, localisation }).filter(([, v]) => v) as [string, string][]).toString();
  const filtered = Boolean(q || categorie || localisation);

  return (
    <div className="space-y-6">
      {!filtered && (
        <section className="rounded-3xl bg-gradient-to-br from-primary/10 via-primary/5 to-transparent px-5 py-6 md:px-8 md:py-8">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Le marché des étudiants</h1>
          <p className="mt-1.5 max-w-lg text-[15px] text-muted-foreground">
            Livres, téléphones, matelas, vêtements… Achète et vends entre étudiants, et récupère en main propre sur le campus.
          </p>
        </section>
      )}

      <Filters />

      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-semibold tracking-tight">
          {q ? <>Résultats pour « {q} »</> : categorie ? categoryLabel(categorie) : "Annonces récentes"}
          {localisation && <span className="font-normal text-muted-foreground"> · {campusLabel(localisation)}</span>}
        </h2>
      </div>

      {initial.items.length ? (
        <ListingFeed initial={initial} query={query} />
      ) : (
        <div className="flex flex-col items-center rounded-3xl border border-dashed border-border px-6 py-16 text-center">
          <SearchX className="size-10 text-muted-foreground" strokeWidth={1.5} />
          <p className="mt-4 font-semibold">{filtered ? "Aucune annonce ne correspond" : "Aucune annonce pour l'instant"}</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {filtered ? "Essaie d'autres mots ou retire un filtre." : "Sois la première personne à vendre quelque chose sur ton campus."}
          </p>
          <div className="mt-5 flex gap-2">
            {filtered && <Button asChild variant="outline"><Link href="/">Tout afficher</Link></Button>}
            <Button asChild><Link href="/ajouter-annonce">Publier une annonce</Link></Button>
          </div>
        </div>
      )}
    </div>
  );
}

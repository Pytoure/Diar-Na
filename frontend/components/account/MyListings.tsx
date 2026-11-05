"use client";
import { useState } from "react";
import Link from "next/link";
import { PackageOpen, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import ListingCard, { gridClass } from "@/components/listing/ListingCard";
import OwnerActions from "@/components/listing/OwnerActions";
import type { ListingCard as Card } from "@/lib/server/listings";
import { cn } from "@/lib/utils";

export default function MyListings({ initial }: { initial: Card[] }) {
  const [items, setItems] = useState(initial);
  const [tab, setTab] = useState<"online" | "sold">("online");
  const online = items.filter((i) => i.statut !== "vendu");
  const sold = items.filter((i) => i.statut === "vendu");
  const shown = tab === "online" ? online : sold;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Mes annonces</h1>
        <Button asChild size="sm"><Link href="/ajouter-annonce"><Plus /> Vendre</Link></Button>
      </div>

      <div className="mt-5 inline-flex rounded-full bg-secondary p-1" role="tablist">
        {([["online", `En ligne (${online.length})`], ["sold", `Vendues (${sold.length})`]] as const).map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={cn("h-9 rounded-full px-4 text-sm font-medium transition", tab === key ? "bg-background shadow-sm" : "text-muted-foreground")}>
            {label}
          </button>
        ))}
      </div>

      {shown.length ? (
        <div className={cn(gridClass, "mt-6")}>
          {shown.map((item) => (
            <div key={item.id} className="space-y-2">
              <ListingCard item={item} />
              <OwnerActions
                id={item.id}
                statut={item.statut}
                compact
                onChange={(s) => setItems((list) => (s === "deleted" ? list.filter((x) => x.id !== item.id) : list.map((x) => (x.id === item.id ? { ...x, statut: s } : x))))}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-6 flex flex-col items-center rounded-3xl border border-dashed border-border px-6 py-16 text-center">
          <PackageOpen className="size-10 text-muted-foreground" strokeWidth={1.5} />
          <p className="mt-4 font-semibold">{tab === "online" ? "Aucune annonce en ligne" : "Aucune vente pour l'instant"}</p>
          <p className="mt-1 text-sm text-muted-foreground">Ce qui dort dans ta chambre peut aider un autre étudiant.</p>
          <Button asChild className="mt-5"><Link href="/ajouter-annonce">Publier une annonce</Link></Button>
        </div>
      )}
    </div>
  );
}

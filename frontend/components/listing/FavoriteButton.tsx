"use client";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { useFavorites } from "@/lib/favorites";
import { cn } from "@/lib/utils";

export default function FavoriteButton({ id, className, withLabel = false }: { id: string; className?: string; withLabel?: boolean }) {
  const { has, toggle } = useFavorites();
  const on = has(id);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const added = toggle(id);
        toast(added ? "Ajouté à tes favoris" : "Retiré de tes favoris");
      }}
      aria-pressed={on}
      aria-label={on ? "Retirer des favoris" : "Ajouter aux favoris"}
      className={cn(
        "flex items-center justify-center gap-2 rounded-full transition active:scale-90",
        withLabel ? "h-11 border border-border px-4 text-sm font-semibold hover:bg-secondary" : "size-9 bg-background/90 shadow-sm backdrop-blur hover:bg-background",
        className
      )}
    >
      <Heart className={cn("size-[18px] transition", on ? "fill-rose-500 text-rose-500" : "text-foreground")} />
      {withLabel && (on ? "Enregistré" : "Enregistrer")}
    </button>
  );
}

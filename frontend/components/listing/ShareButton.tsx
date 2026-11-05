"use client";
import { Share2 } from "lucide-react";
import { toast } from "sonner";

export default function ShareButton({ title }: { title: string }) {
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) return await navigator.share({ title, text: `${title} sur Diar na`, url });
      await navigator.clipboard.writeText(url);
      toast.success("Lien copié");
    } catch {
      /* partage annulé */
    }
  };
  return (
    <button type="button" onClick={share} className="flex h-11 items-center justify-center gap-2 rounded-full border border-border px-4 text-sm font-semibold transition hover:bg-secondary active:scale-95">
      <Share2 className="size-[18px]" /> Partager
    </button>
  );
}

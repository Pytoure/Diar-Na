"use client";
import { useEffect, useRef, useState } from "react";
import { Flag, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

const REASONS = [
  ["arnaque", "Arnaque ou fraude"],
  ["interdit", "Article interdit"],
  ["inapproprie", "Contenu inapproprié"],
  ["doublon", "Doublon ou spam"],
  ["autre", "Autre"],
] as const;

export default function ReportButton({ id }: { id: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const send = async () => {
    if (!reason) return toast.error("Choisis un motif");
    setBusy(true);
    try {
      await api(`/api/annonces/${id}/report`, { method: "POST", json: { reason, details } });
      toast.success("Merci, l'équipe va examiner cette annonce.");
      setOpen(false);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <Flag className="size-4" /> Signaler l&apos;annonce
      </button>
      <dialog ref={ref} onClose={() => setOpen(false)} onClick={(e) => e.target === ref.current && setOpen(false)} className="m-auto w-[min(92vw,400px)] rounded-3xl border border-border bg-background p-6 text-foreground shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm">
        <h2 className="text-lg font-semibold">Signaler cette annonce</h2>
        <p className="mt-1 text-sm text-muted-foreground">Ton signalement est anonyme pour le vendeur.</p>
        <div className="mt-4 space-y-2" role="radiogroup" aria-label="Motif">
          {REASONS.map(([value, label]) => (
            <label key={value} className="flex cursor-pointer items-center gap-3 rounded-xl border border-border px-3.5 py-2.5 text-sm has-[:checked]:border-foreground">
              <input type="radio" name="reason" value={value} checked={reason === value} onChange={() => setReason(value)} className="accent-foreground" /> {label}
            </label>
          ))}
        </div>
        <textarea value={details} onChange={(e) => setDetails(e.target.value.slice(0, 500))} rows={3} placeholder="Précisions (facultatif)" className="mt-3 w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50" />
        <div className="mt-4 flex gap-2">
          <Button variant="outline" className="flex-1" onClick={() => setOpen(false)}>Annuler</Button>
          <Button variant="destructive" className="flex-1" onClick={send} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : "Signaler"}</Button>
        </div>
      </dialog>
    </>
  );
}

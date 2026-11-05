"use client";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";

// Boîte de confirmation accessible (élément <dialog> natif : focus, Échap, fond).
export default function ConfirmDialog({
  open, title, description, confirmLabel, onConfirm, onClose, busy = false,
}: { open: boolean; title: string; description: string; confirmLabel: string; onConfirm: () => void; onClose: () => void; busy?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[min(92vw,380px)] rounded-3xl border border-border bg-background p-6 text-foreground shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
      <div className="mt-6 flex gap-2">
        <Button variant="outline" className="flex-1" onClick={onClose} disabled={busy}>Annuler</Button>
        <Button variant="destructive" className="flex-1" onClick={onConfirm} disabled={busy}>{confirmLabel}</Button>
      </div>
    </dialog>
  );
}

"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { Status } from "@/lib/constants";
import ConfirmDialog from "./ConfirmDialog";

export default function OwnerActions({ id, statut, compact = false, onChange }: { id: string; statut: Status; compact?: boolean; onChange?: (s: Status | "deleted") => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const setStatus = async (next: Status) => {
    setBusy(true);
    try {
      await api(`/api/annonces/${id}`, { method: "PATCH", json: { statut: next } });
      toast.success(next === "vendu" ? "Bravo pour la vente 🎉" : "Annonce remise en ligne");
      onChange?.(next);
      router.refresh();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api(`/api/annonces/${id}`, { method: "DELETE" });
      toast.success("Annonce supprimée");
      setConfirm(false);
      if (onChange) onChange("deleted");
      else router.replace("/mes-annonces");
      router.refresh();
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  };

  const size = compact ? "sm" : "lg";
  return (
    <div className={compact ? "flex gap-1.5" : "grid grid-cols-3 gap-2"}>
      <Button asChild variant="outline" size={size} className={compact ? "flex-1" : ""}>
        <Link href={`/modifier-annonce/${id}`}><Pencil /> {compact ? "" : "Modifier"}</Link>
      </Button>
      {statut === "vendu" ? (
        <Button variant="outline" size={size} disabled={busy} onClick={() => setStatus("disponible")} className={compact ? "flex-[2]" : ""}>
          <RotateCcw /> Remettre en vente
        </Button>
      ) : (
        <Button variant="secondary" size={size} disabled={busy} onClick={() => setStatus("vendu")} className={compact ? "flex-[2]" : ""}>
          <CheckCircle2 /> Vendu
        </Button>
      )}
      <Button variant="outline" size={size} disabled={busy} onClick={() => setConfirm(true)} className="text-destructive hover:text-destructive" aria-label="Supprimer">
        <Trash2 /> {compact ? "" : "Supprimer"}
      </Button>
      <ConfirmDialog
        open={confirm}
        title="Supprimer cette annonce ?"
        description="Elle disparaîtra définitivement, avec ses photos."
        confirmLabel="Supprimer"
        busy={busy}
        onConfirm={remove}
        onClose={() => setConfirm(false)}
      />
    </div>
  );
}

"use client";
import { useState } from "react";
import { LogOut, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

export default function AccountActions() {
  const [busy, setBusy] = useState(false);
  const run = async (path: string, message: string) => {
    setBusy(true);
    try {
      await api(path, { method: "POST" });
      toast(message);
      // Rechargement complet voulu : l'en-tête et les onglets repartent sans session.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  };
  return (
    <div className="mt-6 space-y-2">
      <Button variant="outline" size="lg" className="w-full" disabled={busy} onClick={() => run("/api/auth/logout", "À bientôt 👋")}>
        <LogOut /> Se déconnecter
      </Button>
      <Button variant="ghost" className="w-full text-muted-foreground" disabled={busy} onClick={() => run("/api/auth/logout-all", "Déconnecté de tous les appareils")}>
        <ShieldOff /> Se déconnecter de tous les appareils
      </Button>
    </div>
  );
}

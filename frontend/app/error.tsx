"use client";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="flex flex-col items-center py-24 text-center">
      <p className="text-5xl">😕</p>
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Oups, quelque chose a coincé</h1>
      <p className="mt-2 max-w-sm text-muted-foreground">Vérifie ta connexion puis réessaie. Si ça continue, préviens l&apos;équipe.</p>
      <Button className="mt-6" onClick={reset}>Réessayer</Button>
    </div>
  );
}

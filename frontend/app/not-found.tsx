import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-24 text-center">
      <p className="text-5xl">🍀</p>
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Page introuvable</h1>
      <p className="mt-2 text-muted-foreground">Cette annonce a peut-être été vendue ou supprimée.</p>
      <Button asChild className="mt-6"><Link href="/">Retour aux annonces</Link></Button>
    </div>
  );
}

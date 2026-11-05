"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { GraduationCap, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { safeNext } from "@/lib/redirect";
import { UNIV_DOMAIN, univEmailSchema } from "@/lib/validation";

// Anciens comptes : renseigner l'email universitaire pour accéder à tout Diar na.
export default function AddEmail() {
  const next = safeNext(useSearchParams().get("next"));
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = univEmailSchema.safeParse(email);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setBusy(true);
    try {
      await api("/api/auth/email", { method: "POST", json: { email: parsed.data } });
      toast.success("C'est tout bon, bienvenue dans la communauté 🍀");
      window.location.assign(next);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-sm py-6" noValidate>
      <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary"><GraduationCap className="size-7" /></span>
      <h1 className="mt-5 text-2xl font-bold tracking-tight">Ton email universitaire</h1>
      <p className="mt-1 text-muted-foreground">Diar na est réservé aux étudiants de l&apos;Université Iba Der Thiam. Ajoute ton adresse @{UNIV_DOMAIN} pour publier et contacter les vendeurs.</p>
      <label htmlFor="v-email" className="mb-1.5 mt-6 block text-sm font-medium">Email universitaire</label>
      <Input id="v-email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} placeholder={`prenom.nom@${UNIV_DOMAIN}`} autoComplete="email" aria-invalid={Boolean(error)} />
      {error && <p className="mt-2 text-sm text-destructive" role="alert">{error}</p>}
      <Button type="submit" size="lg" className="mt-4 w-full" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : "Enregistrer"}</Button>
    </form>
  );
}

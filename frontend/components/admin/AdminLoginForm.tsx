"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";

export default function AdminLoginForm() {
  const params = useSearchParams();
  const next = params.get("next")?.startsWith("/admin") ? params.get("next")! : "/admin";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(params.get("refus") ? "Ce compte n'a pas accès à l'administration." : "");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/admin/login", { method: "POST", json: { email, password } });
      window.location.assign(next);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="w-full max-w-sm rounded-3xl border border-border bg-background p-7 shadow-sm" noValidate>
      <span className="flex size-12 items-center justify-center rounded-2xl bg-foreground text-background"><ShieldCheck className="size-6" /></span>
      <h1 className="mt-4 text-xl font-bold tracking-tight">Administration Diar na</h1>
      <p className="mt-1 text-sm text-muted-foreground">Accès réservé aux administrateurs.</p>
      <label htmlFor="a-email" className="mb-1.5 mt-6 block text-sm font-medium">Email</label>
      <Input id="a-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
      <label htmlFor="a-pass" className="mb-1.5 mt-4 block text-sm font-medium">Mot de passe</label>
      <Input id="a-pass" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
      {error && <p className="mt-3 rounded-xl bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive" role="alert">{error}</p>}
      <Button type="submit" size="lg" className="mt-5 w-full bg-foreground text-background hover:bg-foreground/90" disabled={busy || !email || !password}>
        {busy ? <Loader2 className="animate-spin" /> : "Se connecter"}
      </Button>
    </form>
  );
}

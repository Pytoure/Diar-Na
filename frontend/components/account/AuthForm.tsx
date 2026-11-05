"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { safeNext } from "@/lib/redirect";
import { loginSchema, registerSchema } from "@/lib/validation";


export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const register = mode === "register";
  const [form, setForm] = useState({ nom: "", tel: "", password: "" });
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((x) => ({ ...x, [k]: "", form: "" }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = (register ? registerSchema : loginSchema).safeParse(form);
    if (!parsed.success) {
      const found: Record<string, string> = {};
      for (const i of parsed.error.issues) found[String(i.path[0])] ||= i.message;
      return setErrors(found);
    }
    setBusy(true);
    try {
      await api(`/api/auth/${register ? "register" : "login"}`, { method: "POST", json: register ? form : { tel: form.tel, password: form.password } });
      toast.success(register ? "Bienvenue sur Diar na 🍀" : "Content de te revoir !");
      // Navigation complète : toute l'interface (en-tête, onglets) repart avec la nouvelle session.
      window.location.assign(next);
    } catch (err) {
      setErrors({ form: (err as Error).message });
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-sm py-6">
      <h1 className="text-2xl font-bold tracking-tight">{register ? "Crée ton compte" : "Connexion"}</h1>
      <p className="mt-1 text-muted-foreground">{register ? "Gratuit, en 30 secondes, avec ton numéro WhatsApp." : "Avec ton numéro et ton mot de passe."}</p>

      <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
        {register && (
          <div>
            <label htmlFor="auth-nom" className="mb-1.5 block text-sm font-medium">Prénom et nom</label>
            <Input id="auth-nom" value={form.nom} onChange={set("nom")} autoComplete="name" maxLength={60} aria-invalid={Boolean(errors.nom)} />
            {errors.nom && <span className="mt-1 block text-sm text-destructive">{errors.nom}</span>}
          </div>
        )}
        <div>
          <label htmlFor="auth-tel" className="mb-1.5 block text-sm font-medium">Numéro WhatsApp</label>
          <Input id="auth-tel" value={form.tel} onChange={set("tel")} type="tel" inputMode="tel" autoComplete="tel" placeholder="77 123 45 67" aria-invalid={Boolean(errors.tel)} />
          {errors.tel ? (
            <span className="mt-1 block text-sm text-destructive">{errors.tel}</span>
          ) : register ? (
            <span className="mt-1 block text-xs text-muted-foreground">Les acheteurs te contacteront sur ce numéro.</span>
          ) : null}
        </div>
        <div>
          <label htmlFor="auth-password" className="mb-1.5 block text-sm font-medium">Mot de passe</label>
          <div className="relative">
            <Input id="auth-password" value={form.password} onChange={set("password")} type={show ? "text" : "password"} autoComplete={register ? "new-password" : "current-password"} className="pr-11" aria-invalid={Boolean(errors.password)} />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary" aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}>
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {errors.password ? (
            <span className="mt-1 block text-sm text-destructive">{errors.password}</span>
          ) : register ? (
            <span className="mt-1 block text-xs text-muted-foreground">8 caractères minimum, avec au moins une lettre et un chiffre.</span>
          ) : null}
        </div>

        {errors.form && <p className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive" role="alert">{errors.form}</p>}

        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : register ? "Créer mon compte" : "Se connecter"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {register ? "Déjà un compte ?" : "Pas encore de compte ?"}{" "}
        <Link href={`/${register ? "connexion" : "inscription"}${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-foreground underline underline-offset-4">
          {register ? "Se connecter" : "Créer un compte"}
        </Link>
      </p>
    </div>
  );
}

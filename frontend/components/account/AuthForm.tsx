"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff, GraduationCap, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { safeNext } from "@/lib/redirect";
import { loginSchema, registerSchema, UNIV_DOMAIN } from "@/lib/validation";

/** 771234567 → « 77 123 45 67 » pendant la saisie. */
const groupPhone = (d: string) => d.replace(/(\d{2})(\d{0,3})(\d{0,2})(\d{0,2}).*/, (_, a, b, c, e) => [a, b, c, e].filter(Boolean).join(" "));

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const register = mode === "register";
  const [form, setForm] = useState({ nom: "", email: "", tel: "", identifiant: "", password: "" });
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [k]: value }));
    setErrors((x) => ({ ...x, [k]: "", form: "" }));
  };

  // Téléphone : uniquement les 9 chiffres locaux (l'indicatif +221 est déjà affiché).
  const onPhone = (raw: string) => {
    let d = raw.replace(/\D/g, "");
    if (d.startsWith("00221")) d = d.slice(5);
    else if (d.startsWith("221") && d.length > 9) d = d.slice(3);
    set("tel", d.slice(0, 9));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = register ? { nom: form.nom, email: form.email, tel: form.tel, password: form.password } : { identifiant: form.identifiant, password: form.password };
    const parsed = (register ? registerSchema : loginSchema).safeParse(payload);
    if (!parsed.success) {
      const found: Record<string, string> = {};
      for (const i of parsed.error.issues) found[String(i.path[0])] ||= i.message;
      return setErrors(found);
    }
    setBusy(true);
    try {
      if (register) {
        await api("/api/auth/register", { method: "POST", json: payload });
        toast.success("Bienvenue sur Diar na 🍀");
        window.location.assign(next);
      } else {
        const res = await api<{ hasEmail: boolean }>("/api/auth/login", { method: "POST", json: payload });
        toast.success("Content de te revoir !");
        window.location.assign(res.hasEmail ? next : `/verifier-email?next=${encodeURIComponent(next)}`);
      }
    } catch (err) {
      setErrors({ form: (err as Error).message });
      setBusy(false);
    }
  };

  const err = (k: string) => errors[k] && <span className="mt-1 block text-sm text-destructive">{errors[k]}</span>;

  return (
    <div className="mx-auto w-full max-w-sm py-6">
      {register && (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          <GraduationCap className="size-3.5" /> Réservé aux étudiants de l&apos;UIDT
        </span>
      )}
      <h1 className="mt-3 text-2xl font-bold tracking-tight">{register ? "Crée ton compte" : "Connexion"}</h1>
      <p className="mt-1 text-muted-foreground">
        {register ? "Diar na est réservé aux étudiants de l'Université Iba Der Thiam de Thiès." : "Avec ton email universitaire ou ton numéro."}
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
        {register ? (
          <>
            <div>
              <label htmlFor="auth-nom" className="mb-1.5 block text-sm font-medium">Prénom et nom</label>
              <Input id="auth-nom" value={form.nom} onChange={(e) => set("nom", e.target.value)} autoComplete="name" maxLength={60} aria-invalid={Boolean(errors.nom)} />
              {err("nom")}
            </div>
            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-sm font-medium">Email universitaire</label>
              <Input id="auth-email" value={form.email} onChange={(e) => set("email", e.target.value)} type="email" inputMode="email" autoComplete="email" placeholder={`prenom.nom@${UNIV_DOMAIN}`} aria-invalid={Boolean(errors.email)} />
              {errors.email ? err("email") : <span className="mt-1 block text-xs text-muted-foreground">Seules les adresses @{UNIV_DOMAIN} sont acceptées.</span>}
            </div>
            <div>
              <label htmlFor="auth-tel" className="mb-1.5 block text-sm font-medium">Numéro WhatsApp</label>
              <div className="flex">
                <span className="flex h-11 shrink-0 items-center gap-1.5 rounded-l-xl border border-r-0 border-input bg-secondary px-3 text-sm font-medium" aria-label="Sénégal, indicatif +221">
                  <span aria-hidden="true">🇸🇳</span> +221
                </span>
                <Input id="auth-tel" value={groupPhone(form.tel)} onChange={(e) => onPhone(e.target.value)} type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="77 123 45 67" className="rounded-l-none" aria-invalid={Boolean(errors.tel)} />
              </div>
              {errors.tel ? err("tel") : <span className="mt-1 block text-xs text-muted-foreground">Les acheteurs te contacteront sur ce numéro.</span>}
            </div>
          </>
        ) : (
          <div>
            <label htmlFor="auth-id" className="mb-1.5 block text-sm font-medium">Email universitaire ou numéro</label>
            <Input id="auth-id" value={form.identifiant} onChange={(e) => set("identifiant", e.target.value)} autoComplete="username" placeholder={`prenom.nom@${UNIV_DOMAIN} ou 77 123 45 67`} aria-invalid={Boolean(errors.identifiant)} />
            {err("identifiant")}
          </div>
        )}
        <div>
          <label htmlFor="auth-password" className="mb-1.5 block text-sm font-medium">Mot de passe</label>
          <div className="relative">
            <Input id="auth-password" value={form.password} onChange={(e) => set("password", e.target.value)} type={show ? "text" : "password"} autoComplete={register ? "new-password" : "current-password"} className="pr-11" aria-invalid={Boolean(errors.password)} />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary" aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}>
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {errors.password ? err("password") : register ? <span className="mt-1 block text-xs text-muted-foreground">8 caractères minimum, avec au moins une lettre et un chiffre.</span> : null}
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

"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Check, Eye, EyeOff, KeyRound, LogOut, MoreHorizontal, ShieldCheck, ShieldOff, Trash2, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ConfirmDialog from "@/components/listing/ConfirmDialog";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Appel d'une action admin, puis rafraîchissement des données de la page. */
function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const run = async (path: string, init: { method: string; json?: unknown }, success: string) => {
    setBusy(true);
    try {
      await api(path, init);
      toast.success(success);
      router.refresh();
      return true;
    } catch (err) {
      toast.error((err as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

function Menu({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative inline-block text-left">
      <button onClick={() => setOpen((o) => !o)} className="flex size-8 items-center justify-center rounded-lg hover:bg-secondary" aria-label="Actions" aria-expanded={open}>
        <MoreHorizontal className="size-4" />
      </button>
      {open && (
        <>
          <button className="fixed inset-0 z-10 cursor-default" aria-hidden="true" tabIndex={-1} onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-20 mt-1 w-56 overflow-hidden rounded-xl border border-border bg-background py-1 shadow-lg" onClick={() => setOpen(false)}>
            {children}
          </div>
        </>
      )}
    </div>
  );
}
function Item({ icon: Icon, children, onClick, danger }: { icon: typeof Eye; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={cn("flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm hover:bg-secondary", danger && "text-destructive")}>
      <Icon className="size-4" /> {children}
    </button>
  );
}

// ---------------- Annonces ----------------
export function ListingActions({ id, hidden, statut }: { id: string; hidden: boolean; statut: string }) {
  const { busy, run } = useAction();
  const [confirm, setConfirm] = useState(false);
  const patch = (json: unknown, msg: string) => run(`/api/admin/annonces/${id}`, { method: "PATCH", json }, msg);
  return (
    <>
      <Menu>
        <Item icon={Eye} onClick={() => window.open(`/produit/${id}`, "_blank")}>Voir l&apos;annonce</Item>
        {hidden ? <Item icon={Eye} onClick={() => patch({ action: "unhide" }, "Annonce réaffichée")}>Réafficher</Item> : <Item icon={EyeOff} onClick={() => patch({ action: "hide" }, "Annonce masquée")}>Masquer</Item>}
        {statut !== "disponible" && <Item icon={Check} onClick={() => patch({ action: "status", statut: "disponible" }, "Remise en ligne")}>Marquer disponible</Item>}
        {statut !== "reserve" && <Item icon={Check} onClick={() => patch({ action: "status", statut: "reserve" }, "Marquée réservée")}>Marquer réservée</Item>}
        {statut !== "vendu" && <Item icon={Check} onClick={() => patch({ action: "status", statut: "vendu" }, "Marquée vendue")}>Marquer vendue</Item>}
        <Item icon={Trash2} danger onClick={() => setConfirm(true)}>Supprimer définitivement</Item>
      </Menu>
      <ConfirmDialog open={confirm} title="Supprimer cette annonce ?" description="L'annonce, ses photos et ses signalements seront effacés. Action irréversible et journalisée." confirmLabel="Supprimer" busy={busy}
        onClose={() => setConfirm(false)} onConfirm={async () => (await run(`/api/admin/annonces/${id}`, { method: "DELETE" }, "Annonce supprimée")) && setConfirm(false)} />
    </>
  );
}

// ---------------- Utilisateurs ----------------
export function UserActions({ id, role, status, protectedAccount, self }: { id: string; role: string; status: string; protectedAccount: boolean; self: boolean }) {
  const { busy, run } = useAction();
  const [dialog, setDialog] = useState<null | "delete" | "ban" | "password">(null);
  const [text, setText] = useState("");
  const patch = (json: unknown, msg: string) => run(`/api/admin/users/${id}`, { method: "PATCH", json }, msg);
  const locked = protectedAccount;
  return (
    <>
      <Menu>
        {!locked && !self && (role === "admin"
          ? <Item icon={ShieldOff} onClick={() => patch({ action: "role", role: "user" }, "Rôle admin retiré")}>Retirer le rôle admin</Item>
          : <Item icon={ShieldCheck} onClick={() => patch({ action: "role", role: "admin" }, "Promu administrateur")}>Promouvoir admin</Item>)}
        {!locked && <Item icon={KeyRound} onClick={() => { setText(""); setDialog("password"); }}>Définir un mot de passe</Item>}
        <Item icon={LogOut} onClick={() => patch({ action: "logoutAll" }, "Sessions révoquées")}>Déconnecter partout</Item>
        {!locked && !self && (status === "banned"
          ? <Item icon={Check} onClick={() => patch({ action: "unban" }, "Compte réactivé")}>Réactiver le compte</Item>
          : <Item icon={Ban} danger onClick={() => { setText(""); setDialog("ban"); }}>Suspendre</Item>)}
        {!locked && !self && <Item icon={Trash2} danger onClick={() => setDialog("delete")}>Supprimer le compte</Item>}
        {locked && <p className="px-3 py-2 text-xs text-muted-foreground">Super-admin protégé (variables Render).</p>}
      </Menu>

      <ConfirmDialog open={dialog === "delete"} title="Supprimer ce compte ?" description="Le compte, toutes ses annonces, photos et signalements seront effacés. Action irréversible." confirmLabel="Supprimer" busy={busy}
        onClose={() => setDialog(null)} onConfirm={async () => (await run(`/api/admin/users/${id}`, { method: "DELETE" }, "Compte supprimé")) && setDialog(null)} />

      <PromptDialog open={dialog === "ban"} title="Suspendre ce compte" label="Motif (visible par l'étudiant)" value={text} onChange={setText} confirm="Suspendre" danger busy={busy}
        onClose={() => setDialog(null)} onConfirm={async () => (await patch({ action: "ban", reason: text }, "Compte suspendu, annonces masquées")) && setDialog(null)} />
      <PromptDialog open={dialog === "password"} title="Nouveau mot de passe" label="8 caractères min., lettre + chiffre" value={text} onChange={setText} confirm="Enregistrer" type="password" busy={busy}
        onClose={() => setDialog(null)} onConfirm={async () => (await patch({ action: "password", password: text }, "Mot de passe modifié, sessions révoquées")) && setDialog(null)} />
    </>
  );
}

function PromptDialog({ open, title, label, value, onChange, confirm, onConfirm, onClose, danger, busy, type = "text" }: {
  open: boolean; title: string; label: string; value: string; onChange: (v: string) => void; confirm: string; onConfirm: () => void; onClose: () => void; danger?: boolean; busy?: boolean; type?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-sm rounded-3xl border border-border bg-background p-6 shadow-2xl" role="dialog" aria-modal="true" aria-label={title}>
        <h2 className="text-lg font-semibold">{title}</h2>
        <label className="mt-4 block text-sm font-medium" htmlFor="prompt-input">{label}</label>
        <Input id="prompt-input" type={type} value={value} onChange={(e) => onChange(e.target.value)} className="mt-1.5" autoFocus />
        <div className="mt-5 flex gap-2">
          <Button variant="outline" className="flex-1" onClick={onClose}>Annuler</Button>
          <Button variant={danger ? "destructive" : "default"} className="flex-1" onClick={onConfirm} disabled={busy}>{confirm}</Button>
        </div>
      </div>
    </div>
  );
}

/** Fiche utilisateur : modifier nom, email, téléphone. */
export function UserEditForm({ id, nom, email, tel, disabled }: { id: string; nom: string; email: string; tel: string; disabled?: boolean }) {
  const { busy, run } = useAction();
  const [form, setForm] = useState({ nom, email, tel: tel.replace(/^221/, "") });
  return (
    <form
      className="grid gap-3 sm:grid-cols-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(`/api/admin/users/${id}`, { method: "PATCH", json: { action: "update", nom: form.nom, email: form.email || undefined, tel: form.tel || undefined } }, "Profil mis à jour");
      }}
    >
      <label className="text-sm"><span className="mb-1 block font-medium">Nom</span><Input value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} disabled={disabled} /></label>
      <label className="text-sm"><span className="mb-1 block font-medium">Email</span><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} disabled={disabled} /></label>
      <label className="text-sm"><span className="mb-1 block font-medium">Téléphone (+221)</span><Input value={form.tel} onChange={(e) => setForm({ ...form, tel: e.target.value })} inputMode="numeric" disabled={disabled} /></label>
      <div className="sm:col-span-3"><Button type="submit" disabled={busy || disabled}>Enregistrer</Button></div>
    </form>
  );
}

/** Création d'un compte (étudiant ou administrateur). */
export function CreateUserButton() {
  const { busy, run } = useAction();
  const [open, setOpen] = useState(false);
  const empty = { role: "user", nom: "", email: "", tel: "", password: "" };
  const [form, setForm] = useState(empty);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });
  return (
    <>
      <Button onClick={() => setOpen(true)}><UserPlus /> Ajouter un utilisateur</Button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <form
            className="w-full max-w-md rounded-3xl border border-border bg-background p-6 shadow-2xl"
            role="dialog" aria-modal="true" aria-label="Ajouter un utilisateur"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await run("/api/admin/users", { method: "POST", json: form }, "Utilisateur créé")) {
                setForm(empty);
                setOpen(false);
              }
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Ajouter un utilisateur</h2>
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-1 hover:bg-secondary" aria-label="Fermer"><X className="size-5" /></button>
            </div>
            <div className="mt-4 grid gap-3">
              <label className="text-sm"><span className="mb-1 block font-medium">Rôle</span>
                <select value={form.role} onChange={set("role")} className="h-11 w-full rounded-xl border border-input bg-background px-3">
                  <option value="user">Étudiant (email @univ-thies.sn)</option>
                  <option value="admin">Administrateur (tout email)</option>
                </select>
              </label>
              <label className="text-sm"><span className="mb-1 block font-medium">Prénom et nom</span><Input value={form.nom} onChange={set("nom")} required /></label>
              <label className="text-sm"><span className="mb-1 block font-medium">Email</span><Input type="email" value={form.email} onChange={set("email")} placeholder={form.role === "user" ? "prenom.nom@univ-thies.sn" : "email@exemple.com"} required /></label>
              <label className="text-sm"><span className="mb-1 block font-medium">Téléphone (+221){form.role === "admin" && " — facultatif"}</span><Input value={form.tel} onChange={set("tel")} inputMode="numeric" placeholder="77 123 45 67" /></label>
              <label className="text-sm"><span className="mb-1 block font-medium">Mot de passe provisoire</span><Input type="text" value={form.password} onChange={set("password")} placeholder="8 caractères, lettre + chiffre" required /></label>
            </div>
            <Button type="submit" className="mt-5 w-full" size="lg" disabled={busy}>Créer le compte</Button>
          </form>
        </div>
      )}
    </>
  );
}

// ---------------- Signalements ----------------
export function ReportActions({ id }: { id: string }) {
  const { busy, run } = useAction();
  const act = (action: "resolve" | "dismiss", hideListing: boolean, msg: string) => run(`/api/admin/reports/${id}`, { method: "PATCH", json: { action, hideListing } }, msg);
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="destructive" disabled={busy} onClick={() => act("resolve", true, "Annonce masquée, signalement traité")}><EyeOff /> Masquer l&apos;annonce</Button>
      <Button size="sm" variant="outline" disabled={busy} onClick={() => act("resolve", false, "Signalement traité")}><Check /> Traité</Button>
      <Button size="sm" variant="ghost" disabled={busy} onClick={() => act("dismiss", false, "Signalement rejeté")}><X /> Rejeter</Button>
    </div>
  );
}

"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Star, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { imageUrl } from "@/lib/api";
import { CAMPUS_LOCATIONS, CATEGORIES, CONDITIONS, MAX_PHOTOS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { listingSchema } from "@/lib/validation";

type Photo = { key: string; existing?: string; file?: File; preview: string };
export type ListingFormInitial = {
  id: string;
  titre: string;
  prix: number;
  categorie: string;
  etat: string;
  localisation: string;
  description: string;
  images: string[];
};

/** Réduit une photo à 1600 px en JPEG avant l'envoi (plus rapide sur réseau mobile, EXIF supprimé). */
async function shrink(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }) : file;
  } catch {
    return file; // format non décodable par le navigateur : le serveur tranchera
  }
}

/** Envoi avec progression (fetch ne donne pas l'avancement de l'upload). */
function send(method: string, url: string, body: FormData, onProgress: (p: number) => void) {
  return new Promise<{ status: number; data: { id?: string; error?: string } }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {}
      resolve({ status: xhr.status, data });
    };
    xhr.onerror = () => reject(new Error("Connexion interrompue. Vérifie ton réseau et réessaie."));
    xhr.send(body);
  });
}

function Choice({ options, value, onChange, label, error }: { options: readonly { value: string; label: string; emoji?: string }[]; value: string; onChange: (v: string) => void; label: string; error?: string }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            aria-pressed={value === o.value}
            className={cn(
              "h-10 rounded-full border px-3.5 text-sm font-medium transition active:scale-95",
              value === o.value ? "border-foreground bg-foreground text-background" : "border-border hover:bg-secondary"
            )}
          >
            {o.emoji && <span aria-hidden="true">{o.emoji} </span>}
            {o.label}
          </button>
        ))}
      </div>
      {error && <p className="mt-1.5 text-sm text-destructive">{error}</p>}
    </fieldset>
  );
}

export default function ListingForm({ initial }: { initial?: ListingFormInitial }) {
  const router = useRouter();
  const editing = Boolean(initial);
  const fileInput = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<Photo[]>(() => (initial?.images ?? []).map((id) => ({ key: id, existing: id, preview: imageUrl(id, "thumb") })));
  const [form, setForm] = useState({
    titre: initial?.titre ?? "",
    prix: initial ? String(initial.prix) : "",
    categorie: initial?.categorie ?? "",
    etat: initial?.etat ?? "",
    localisation: initial?.localisation ?? "",
    description: initial?.description ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState<number | null>(null);
  const [preparing, setPreparing] = useState(false);

  // Libère les aperçus locaux.
  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(() => () => photosRef.current.forEach((p) => p.file && URL.revokeObjectURL(p.preview)), []);

  const update = (key: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  const addFiles = async (list: FileList | null) => {
    const files = Array.from(list ?? []).filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
    const room = MAX_PHOTOS - photos.length;
    if (files.length > room) toast(`${MAX_PHOTOS} photos maximum`);
    setPreparing(true);
    const ready = await Promise.all(files.slice(0, room).map(shrink));
    setPreparing(false);
    setPhotos((p) => [...p, ...ready.map((file) => ({ key: `${file.name}-${Math.random()}`, file, preview: URL.createObjectURL(file) }))]);
    setErrors((e) => ({ ...e, photos: "" }));
  };

  const removePhoto = (key: string) => setPhotos((p) => {
    const target = p.find((x) => x.key === key);
    if (target?.file) URL.revokeObjectURL(target.preview);
    return p.filter((x) => x.key !== key);
  });
  const makeCover = (key: string) => setPhotos((p) => [...p.filter((x) => x.key === key), ...p.filter((x) => x.key !== key)]);

  const priceHint = useMemo(() => {
    const n = Number(form.prix);
    return form.prix && Number.isFinite(n) ? `${new Intl.NumberFormat("fr-FR").format(n)} FCFA` : "";
  }, [form.prix]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = listingSchema.safeParse(form);
    const next: Record<string, string> = {};
    if (!parsed.success) for (const issue of parsed.error.issues) next[String(issue.path[0])] ||= issue.message;
    if (!photos.length) next.photos = "Ajoute au moins une photo";
    setErrors(next);
    if (Object.keys(next).length) {
      toast.error(Object.values(next)[0]);
      return;
    }

    const body = new FormData();
    Object.entries(parsed.data!).forEach(([k, v]) => body.append(k, String(v)));
    // En modification, les photos déjà en ligne restent d'abord (dans l'ordre choisi), les nouvelles ensuite.
    const kept = photos.filter((p) => p.existing);
    const added = photos.filter((p) => p.file);
    if (editing) body.append("keep", JSON.stringify(kept.map((p) => p.existing)));
    (editing ? added : photos).forEach((p) => p.file && body.append("photos", p.file));

    setProgress(0);
    try {
      const res = await send(editing ? "PATCH" : "POST", editing ? `/api/annonces/${initial!.id}` : "/api/annonces", body, setProgress);
      if (res.status === 401) {
        toast.error("Ta session a expiré, reconnecte-toi.");
        router.push(`/connexion?next=${encodeURIComponent(location.pathname)}`);
        return;
      }
      if (res.status >= 400) throw new Error(res.data.error || "La publication a échoué");
      toast.success(editing ? "Annonce mise à jour" : "Annonce publiée 🎉");
      router.push(`/produit/${editing ? initial!.id : res.data.id}`);
      router.refresh();
    } catch (err) {
      toast.error((err as Error).message);
      setProgress(null);
    }
  };

  const busy = progress !== null;
  return (
    <form onSubmit={submit} className="space-y-7" noValidate>
      {/* Photos */}
      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-sm font-medium">Photos</h2>
          <span className="text-xs text-muted-foreground">{photos.length}/{MAX_PHOTOS} · la première est la couverture</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {photos.map((p, i) => (
            <div key={p.key} className="relative aspect-square overflow-hidden rounded-xl bg-secondary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.preview} alt={`Photo ${i + 1}`} className="size-full object-cover" />
              <button type="button" onClick={() => removePhoto(p.key)} className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full bg-black/60 text-white" aria-label={`Retirer la photo ${i + 1}`}>
                <X className="size-3.5" />
              </button>
              {i === 0 ? (
                <span className="absolute bottom-1 left-1 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">Couverture</span>
              ) : (
                <button type="button" onClick={() => makeCover(p.key)} disabled={editing && Boolean(p.file) && photos.some((x) => x.existing)} className="absolute bottom-1 left-1 flex size-6 items-center justify-center rounded-full bg-black/60 text-white disabled:hidden" aria-label="Mettre en couverture">
                  <Star className="size-3.5" />
                </button>
              )}
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className={cn("flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed text-muted-foreground transition hover:border-primary hover:text-primary", errors.photos ? "border-destructive" : "border-border")}
            >
              {preparing ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}
              <span className="text-xs font-medium">Ajouter</span>
            </button>
          )}
        </div>
        <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
        {errors.photos && <p className="mt-1.5 text-sm text-destructive">{errors.photos}</p>}
      </section>

      {/* Titre et prix */}
      <div className="grid gap-5 sm:grid-cols-[1fr_200px]">
        <div>
          <label htmlFor="f-titre" className="mb-2 block text-sm font-medium">Titre</label>
          <Input id="f-titre" value={form.titre} onChange={(e) => update("titre", e.target.value)} placeholder="Ex. Calculatrice Casio fx-92, peu servie" maxLength={80} aria-invalid={Boolean(errors.titre)} />
          {errors.titre && <span className="mt-1.5 block text-sm text-destructive">{errors.titre}</span>}
        </div>
        <div>
          <label htmlFor="f-prix" className="mb-2 block text-sm font-medium">Prix (FCFA)</label>
          <Input id="f-prix" value={form.prix} onChange={(e) => update("prix", e.target.value.replace(/\D/g, "").slice(0, 8))} inputMode="numeric" placeholder="0 = gratuit" aria-invalid={Boolean(errors.prix)} />
          <span className={cn("mt-1.5 block text-sm", errors.prix ? "text-destructive" : "text-muted-foreground")}>{errors.prix || priceHint || " "}</span>
        </div>
      </div>

      <Choice label="Catégorie" options={CATEGORIES} value={form.categorie} onChange={(v) => update("categorie", v)} error={errors.categorie && "Choisis une catégorie"} />
      <Choice label="État" options={CONDITIONS} value={form.etat} onChange={(v) => update("etat", v)} error={errors.etat && "Choisis l'état de l'article"} />
      <Choice label="Où récupérer l'article ?" options={CAMPUS_LOCATIONS} value={form.localisation} onChange={(v) => update("localisation", v)} error={errors.localisation && "Choisis un lieu"} />

      <div>
        <label htmlFor="f-description" className="mb-2 flex items-baseline justify-between text-sm font-medium">
          Description <span className="text-xs font-normal text-muted-foreground">{form.description.length}/1000</span>
        </label>
        <textarea
          id="f-description"
          value={form.description}
          onChange={(e) => update("description", e.target.value.slice(0, 1000))}
          rows={5}
          placeholder="Marque, taille, défauts éventuels, disponibilités pour la remise…"
          className="w-full resize-y rounded-xl border border-input bg-background px-3.5 py-3 text-base shadow-xs outline-none transition placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm"
        />
      </div>

      <div className="pb-safe sticky bottom-16 -mx-4 border-t border-border/70 bg-background/90 px-4 py-3 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:p-0">
        <Button type="submit" size="lg" className="relative w-full overflow-hidden" disabled={busy || preparing}>
          {busy && <span className="absolute inset-y-0 left-0 bg-white/20 transition-all" style={{ width: `${progress}%` }} />}
          {busy ? (
            <><Loader2 className="animate-spin" /> {progress! < 100 ? `Envoi des photos… ${progress} %` : "Finalisation…"}</>
          ) : editing ? "Enregistrer les modifications" : "Publier l'annonce"}
        </Button>
      </div>
    </form>
  );
}

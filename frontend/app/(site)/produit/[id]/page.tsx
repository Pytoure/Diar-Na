import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { cache } from "react";
import { ChevronLeft, Clock, EyeOff, MapPin, ShieldCheck, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import ContactButton from "@/components/listing/ContactButton";
import FavoriteButton from "@/components/listing/FavoriteButton";
import Gallery from "@/components/listing/Gallery";
import OwnerActions from "@/components/listing/OwnerActions";
import ReportButton from "@/components/listing/ReportButton";
import ShareButton from "@/components/listing/ShareButton";
import { campusLabel, categoryLabel, conditionLabel, formatPrice } from "@/lib/constants";
import { formatPhone } from "@/lib/phone";
import { currentUser } from "@/lib/server/auth";
import { getListing, recordView } from "@/lib/server/listings";
import { timeAgo } from "@/lib/time";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

// Une seule lecture par requête, partagée entre les métadonnées et la page.
const viewer = cache(currentUser);
const load = cache(async (id: string) => getListing(id, await viewer()));
const BOT = /bot|crawl|spider|preview|whatsapp|facebookexternalhit|slurp/i;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const listing = await load((await params).id);
  if (!listing) return { title: "Annonce introuvable" };
  const description = `${formatPrice(listing.prix)} · ${conditionLabel(listing.etat)} · ${campusLabel(listing.localisation)}. ${listing.description.slice(0, 120)}`;
  return {
    title: listing.titre,
    description,
    // Aperçu WhatsApp / Instagram avec la vraie photo de l'annonce.
    openGraph: { title: `${listing.titre} · ${formatPrice(listing.prix)}`, description, images: [{ url: `/api/images/${listing.cover}`, alt: listing.titre }] },
    twitter: { card: "summary_large_image", images: [`/api/images/${listing.cover}`] },
  };
}

export default async function ProduitPage({ params }: Props) {
  const { id } = await params;
  const listing = await load(id);
  if (!listing) notFound();
  const user = await viewer();
  const h = await headers();
  // Vue comptée après l'envoi de la page (aucun ralentissement), hors vendeur et robots.
  if (!listing.isOwner && !BOT.test(h.get("user-agent") ?? "")) {
    const key = user?.id ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
    after(() => recordView(listing.id, key).catch(() => {}));
  }
  const sold = listing.statut === "vendu";
  const message = encodeURIComponent(`Salut ${listing.vendeurNom.split(" ")[0]} ! Je suis intéressé·e par ton annonce « ${listing.titre} » (${formatPrice(listing.prix)}) sur Diar na. Elle est toujours disponible ?`);

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" /> Annonces
      </Link>

      <div className="grid gap-6 md:grid-cols-[1.25fr_1fr] md:gap-10">
        <Gallery images={listing.images} alt={listing.titre} sold={sold} />

        <div className="space-y-6">
          <div>
            <div className="flex flex-wrap gap-1.5">
              {listing.statut !== "disponible" && (
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${sold ? "bg-foreground text-background" : "bg-amber-400 text-amber-950"}`}>{sold ? "Vendu" : "Réservé"}</span>
              )}
              <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium">{categoryLabel(listing.categorie)}</span>
              <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium">{conditionLabel(listing.etat)}</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight md:text-3xl">{listing.titre}</h1>
            <p className="tabular mt-2 text-3xl font-bold text-primary">{formatPrice(listing.prix)}</p>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1"><MapPin className="size-4" /> {campusLabel(listing.localisation)}</span>
              <span className="flex items-center gap-1"><Clock className="size-4" /> {timeAgo(listing.createdAt)}</span>
              <span className="flex items-center gap-1"><Tag className="size-4" /> Vendu par {listing.vendeurNom}</span>
            </div>
          </div>

          {listing.hidden && (
            <p className="flex gap-2 rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">
              <EyeOff className="size-4 shrink-0" /> Cette annonce est masquée par la modération : elle n&apos;est plus visible des autres étudiants. Contacte l&apos;équipe si c&apos;est une erreur.
            </p>
          )}
          {listing.isOwner ? (
            <div className="space-y-2 rounded-2xl border border-border p-4">
              <p className="text-sm font-medium">C&apos;est ton annonce</p>
              <OwnerActions id={listing.id} statut={listing.statut} />
            </div>
          ) : sold ? (
            <p className="rounded-2xl bg-secondary p-4 text-sm text-muted-foreground">Cet article a déjà trouvé preneur.</p>
          ) : listing.whatsapp ? (
            <ContactButton id={listing.id} href={`https://wa.me/${listing.whatsapp}?text=${message}`} />
          ) : user ? (
            <div className="rounded-2xl border border-border p-4">
              <p className="text-sm text-muted-foreground">Ajoute ton email universitaire pour contacter les vendeurs : Diar na est réservé aux étudiants de l&apos;UIDT.</p>
              <Button asChild size="lg" className="mt-3 w-full">
                <Link href={`/verifier-email?next=/produit/${listing.id}`}>Ajouter mon email @univ-thies.sn</Link>
              </Button>
            </div>
          ) : (
            <div className="rounded-2xl border border-border p-4">
              <p className="text-sm text-muted-foreground">Connecte-toi pour contacter le vendeur. Les numéros ne sont visibles que par les étudiants de l&apos;UIDT inscrits, pour les protéger.</p>
              <Button asChild size="lg" className="mt-3 w-full">
                <Link href={`/connexion?next=/produit/${listing.id}`}>Se connecter pour contacter</Link>
              </Button>
            </div>
          )}

          <div className="flex gap-2">
            <FavoriteButton id={listing.id} withLabel className="flex-1" />
            <ShareButton title={listing.titre} />
          </div>

          {listing.description && (
            <section>
              <h2 className="text-sm font-semibold">Description</h2>
              <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-foreground/90">{listing.description}</p>
            </section>
          )}

          {!listing.isOwner && listing.whatsapp && !sold && (
            <p className="text-xs text-muted-foreground">Numéro du vendeur : {formatPhone(listing.whatsapp)}</p>
          )}

          {user?.verified && !listing.isOwner && <ReportButton id={listing.id} />}

          <aside className="flex gap-3 rounded-2xl bg-primary/5 p-4 text-sm">
            <ShieldCheck className="size-5 shrink-0 text-primary" />
            <div>
              <p className="font-medium">Achète en toute sécurité</p>
              <p className="mt-1 text-muted-foreground">Rencontre-toi dans un lieu fréquenté du campus, vérifie l&apos;article avant de payer et ne paie jamais à l&apos;avance. <Link href="/aide" className="font-medium text-foreground underline underline-offset-2">Nos conseils</Link></p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

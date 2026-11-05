import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import ListingForm from "@/components/listing/ListingForm";
import { currentUser } from "@/lib/server/auth";
import { getListing } from "@/lib/server/listings";

export const metadata: Metadata = { title: "Modifier l'annonce" };

export default async function ModifierAnnonce({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect(`/connexion?next=/modifier-annonce/${id}`);
  const listing = await getListing(id, user);
  // Une annonce d'un autre vendeur ne doit même pas révéler son existence.
  if (!listing || !listing.isOwner) notFound();
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-7 text-2xl font-bold tracking-tight">Modifier l&apos;annonce</h1>
      <ListingForm initial={{ id: listing.id, titre: listing.titre, prix: listing.prix, categorie: listing.categorie, etat: listing.etat, localisation: listing.localisation, description: listing.description, images: listing.images }} />
    </div>
  );
}

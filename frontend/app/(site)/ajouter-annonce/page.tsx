import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ListingForm from "@/components/listing/ListingForm";
import { currentUser } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Vendre un article" };

export default async function AjouterAnnonce() {
  const user = await currentUser();
  if (!user) redirect("/connexion?next=/ajouter-annonce");
  if (!user.verified) redirect("/verifier-email?next=/ajouter-annonce");
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold tracking-tight">Vendre un article</h1>
      <p className="mt-1 mb-7 text-muted-foreground">Des photos nettes et un prix juste, et ça part vite.</p>
      <ListingForm />
    </div>
  );
}

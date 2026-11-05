import type { Metadata } from "next";
import { redirect } from "next/navigation";
import MyListings from "@/components/account/MyListings";
import { currentUser } from "@/lib/server/auth";
import { listMine } from "@/lib/server/listings";

export const metadata: Metadata = { title: "Mes annonces" };
export const dynamic = "force-dynamic";

export default async function MesAnnonces() {
  const user = await currentUser();
  if (!user) redirect("/connexion?next=/mes-annonces");
  return <MyListings initial={await listMine(user.id)} />;
}

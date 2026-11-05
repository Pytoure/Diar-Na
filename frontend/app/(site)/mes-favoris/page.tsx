import type { Metadata } from "next";
import Favorites from "@/components/account/Favorites";

export const metadata: Metadata = { title: "Mes favoris" };

export default function MesFavoris() {
  return <Favorites />;
}

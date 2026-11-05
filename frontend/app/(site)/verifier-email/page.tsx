import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AddEmail from "@/components/account/AddEmail";
import { currentUser } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Ton email universitaire", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function VerifierEmail() {
  const user = await currentUser();
  if (!user) redirect("/connexion?next=/verifier-email");
  if (user.verified) redirect("/");
  return <Suspense><AddEmail /></Suspense>;
}

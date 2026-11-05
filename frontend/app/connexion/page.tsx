import type { Metadata } from "next";
import { Suspense } from "react";
import AuthForm from "@/components/account/AuthForm";

export const metadata: Metadata = { title: "Connexion", robots: { index: false } };

export default function Connexion() {
  return <Suspense><AuthForm mode="login" /></Suspense>;
}

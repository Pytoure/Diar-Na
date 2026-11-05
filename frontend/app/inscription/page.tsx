import type { Metadata } from "next";
import { Suspense } from "react";
import AuthForm from "@/components/account/AuthForm";

export const metadata: Metadata = { title: "Créer un compte", robots: { index: false } };

export default function Inscription() {
  return <Suspense><AuthForm mode="register" /></Suspense>;
}

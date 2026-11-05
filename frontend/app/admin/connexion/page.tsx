import type { Metadata } from "next";
import { Suspense } from "react";
import AdminLoginForm from "@/components/admin/AdminLoginForm";

export const metadata: Metadata = { title: "Connexion admin", robots: { index: false, follow: false } };

export default function AdminConnexion() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-secondary/40 px-4">
      <Suspense><AdminLoginForm /></Suspense>
    </main>
  );
}

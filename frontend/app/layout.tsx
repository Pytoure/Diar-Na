import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { connection } from "next/server";
import { Toaster } from "sonner";
import "./globals.css";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import TabBar from "@/components/site/TabBar";
import { currentUser } from "@/lib/server/auth";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://diar-na.onrender.com";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#16a34a",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Diar na · Le marché des étudiants", template: "%s · Diar na" },
  description: "Achète et vends entre étudiants : livres, téléphones, mobilier de chambre, vêtements… Directement sur le campus, contact par WhatsApp.",
  applicationName: "Diar na",
  keywords: ["étudiants", "campus", "université", "occasion", "petites annonces", "Thiès", "Sénégal", "Diar na"],
  authors: [{ name: "NeoDigital" }],
  creator: "Moïse Birame Touré",
  openGraph: {
    type: "website",
    locale: "fr_SN",
    siteName: "Diar na",
    title: "Diar na · Le marché des étudiants",
    description: "Achète et vends entre étudiants, directement sur le campus.",
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "Diar na, le marché des étudiants" }],
  },
  twitter: { card: "summary_large_image", images: ["/og-image.jpg"] },
  robots: { index: true, follow: true },
};

async function safeUser() {
  // L'en-tête dépend de la session : rendu à chaque requête (signal à Next.js, hors du try/catch).
  await connection();
  try {
    return await currentUser();
  } catch (err) {
    console.error("[session]", err);
    return null;
  }
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await safeUser();
  return (
    <html lang="fr" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="flex min-h-dvh flex-col bg-background text-foreground antialiased">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-background focus:px-4 focus:py-2 focus:shadow">
          Aller au contenu
        </a>
        <Header user={user} />
        <main id="contenu" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-28 md:pb-12">
          {children}
        </main>
        <Footer />
        <TabBar loggedIn={Boolean(user)} />
        <Toaster position="top-center" richColors closeButton duration={3000} toastOptions={{ className: "font-sans" }} />
      </body>
    </html>
  );
}

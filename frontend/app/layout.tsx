import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Toaster } from "sonner";
import "./globals.css";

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

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="flex min-h-dvh flex-col bg-background text-foreground antialiased">
        {children}
        <Toaster position="top-center" richColors closeButton duration={3000} toastOptions={{ className: "font-sans" }} />
      </body>
    </html>
  );
}

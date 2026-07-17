import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "../components/Header";
import Footer from "../components/Footer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap", 
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#16a34a", 
};

// URL de base de ton projet sur Render
const BASE_URL = "https://diar-na.onrender.com";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL), // Définit la base pour toutes les URLs relatives
  title: {
    default: "Diar na | Le Marché Résilient du Sénégal",
    template: "%s | Diar na",
  },
  description: "La plateforme n°1 au Sénégal pour vendre et acheter des pépites d'occasion. De la campagne à Dakar, bâtissez votre stock.",
  keywords: ["Sénégal", "occasion", "vente", "achat", "Diar na", "E-Commerce", "Dakar", "outils", "business"],
  authors: [{ name: "NeoDigital" }],
  creator: "Moïse Birame Touré",
  openGraph: {
    type: "website",
    locale: "fr_SN",
    url: BASE_URL,
    siteName: "Diar na",
    title: "Diar na | Le Marché des Pépites au Sénégal",
    description: "Vendez et achetez en toute sécurité. Directement de vendeur à acheteur.",
    images: [
      {
        url: `${BASE_URL}/og-image.jpg`, // URL ABSOLUE REQUISE POUR WHATSAPP
        width: 1200,
        height: 630,
        alt: "Diar na - Marché Sénégal",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Diar na | Marché Sénégal",
    description: "Vendez vos outils d'occasion en un clic.",
    images: [`${BASE_URL}/og-image.jpg`], // URL ABSOLUE ICI AUSSI
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="scroll-smooth">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased 
        bg-white text-zinc-900 selection:bg-green-100 selection:text-green-800
        flex flex-col min-h-screen overflow-x-hidden`}
      >
        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-[100] focus:p-4 focus:bg-white focus:text-green-600 font-bold">
          Passer au contenu principal
        </a>

        <Header />
        
        <main id="main-content" className="flex-grow w-full relative">
          {children}
        </main>

        <Footer />
        
        <div id="notifications-portal" />
      </body>
    </html>
  );
}
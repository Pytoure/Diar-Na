"use client";

import Link from "next/link";
import Image from "next/image";
import { BsFacebook, BsInstagram, BsTwitter, BsWhatsapp } from "react-icons/bs";
import { SUPPORT_PHONE } from "@/lib/constants"; // Importation de ta constante locale

const Footer = () => {
  return (
    <footer className="bg-white border-t border-zinc-100 mt-20">
      <div className="max-w-7xl mx-auto px-6 py-16">
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 items-start">
          
          {/* IDENTITÉ : Simplifiée au maximum */}
          <div className="flex flex-col items-center md:items-start gap-4">
            <Link href="/" className="opacity-90 hover:opacity-100 transition">
              <Image src="/logo.png" alt="Marché Sénégal" width={50} height={50} className="rounded-xl" />
            </Link>
            <p className="text-zinc-500 text-sm leading-relaxed max-w-xs text-center md:text-left">
              La solution la plus simple pour vendre et acheter au Sénégal. Directement sur WhatsApp.
            </p>
          </div>

          {/* NAVIGATION : Verticale et aérée */}
          <div className="flex flex-col items-center md:items-start gap-3">
            <h3 className="font-bold text-zinc-900 mb-2 uppercase tracking-widest text-xs">Navigation</h3>
            <nav className="flex flex-col items-center md:items-start gap-3 text-zinc-600 font-medium text-sm">
              <Link href="/" className="hover:text-blue-600 transition">Accueil</Link>
              <Link href="/mes-favoris" className="hover:text-blue-600 transition">Mes favoris</Link>
              <Link href="/mes-annonces" className="hover:text-blue-600 transition">Mes annonces</Link>
            </nav>
          </div>

          {/* RÉSEAUX : Design minimaliste (Gris puis couleur) */}
          <div className="flex flex-col items-center md:items-start gap-3">
            <h3 className="font-bold text-zinc-900 mb-2 uppercase tracking-widest text-xs">Nous rejoindre</h3>
            <div className="flex gap-3">
              <SocialLink href="#" icon={<BsFacebook size={18} />} hoverColor="hover:bg-blue-600" />
              <SocialLink href="#" icon={<BsInstagram size={18} />} hoverColor="hover:bg-pink-500" />
              <SocialLink href="#" icon={<BsTwitter size={18} />} hoverColor="hover:bg-sky-500" />
              {/* Utilisation de la constante modulaire ici */}
              <SocialLink href={`https://wa.me/${SUPPORT_PHONE}`} icon={<BsWhatsapp size={18} />} hoverColor="hover:bg-green-500" />
            </div>
          </div>

        </div>

        {/* COPYRIGHT : Très discret */}
        <div className="mt-16 pt-8 border-t border-zinc-50 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-zinc-400 text-xs font-medium">
            &copy; {new Date().getFullYear()} MARCHÉ SÉNÉGAL
          </p>
          <div className="flex gap-6 text-zinc-400 text-xs">
            <Link href="/mentions" className="hover:text-zinc-900">Mentions légales</Link>
            <Link href="/aide" className="hover:text-zinc-900">Aide</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

// Interface pour sécuriser le typage TypeScript de ton helper
interface SocialLinkProps {
  href: string;
  icon: React.ReactNode;
  hoverColor: string;
}

const SocialLink = ({ href, icon, hoverColor }: SocialLinkProps) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className={`w-10 h-10 flex items-center justify-center rounded-full bg-zinc-100 text-zinc-500 transition-all duration-300 hover:text-white ${hoverColor}`}
  >
    {icon}
  </a>
);

export default Footer;
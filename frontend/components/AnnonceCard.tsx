"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { BsWhatsapp, BsHeart, BsHeartFill } from "react-icons/bs";
import { IoLocationOutline } from "react-icons/io5";

interface AnnonceCardProps {
  _id: string;
  id?: string;
  titre: string;
  prix?: number | string;
  image: string;
  localisation: string;
  whatsapp: string;
  statut: string;
}

const AnnonceCard: React.FC<AnnonceCardProps> = ({ 
  _id, 
  id, 
  titre, 
  prix = 0, 
  image, 
  localisation, 
  whatsapp, 
  statut 
}) => {
  const [favori, setFavori] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [currentUrl, setCurrentUrl] = useState("");

  const itemID = _id || id;

useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
      
      if (typeof window !== "undefined") {
        setCurrentUrl(window.location.origin);
        // Typage du tableau récupéré depuis le localStorage
        const favoris: AnnonceCardProps[] = JSON.parse(localStorage.getItem("favoris") || "[]");
        if (itemID) {
          // Remplacement du 'item: any' par la structure stricte
          const found = favoris.some((item) => (item._id === itemID || item.id === itemID));
          setFavori(found);
        }
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [itemID]);

  const toggleFavori = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!itemID) return;

    // Même chose ici : on type explicitement le tableau de favoris
    const favoris: AnnonceCardProps[] = JSON.parse(localStorage.getItem("favoris") || "[]");
    
    if (favori) {
      // Filtrage proprement typé
      const nouveauxFavoris = favoris.filter((item) => (item._id !== itemID && item.id !== itemID));
      localStorage.setItem("favoris", JSON.stringify(nouveauxFavoris));
      setFavori(false);
    } else {
      const nouvelleAnnonce: AnnonceCardProps = { _id: itemID, id: itemID, titre, prix, image, localisation, whatsapp, statut };
      localStorage.setItem("favoris", JSON.stringify([...favoris, nouvelleAnnonce]));
      setFavori(true);
    }

    window.dispatchEvent(new Event("storage"));
  };

  const lienProduit = `${currentUrl}/produit/${itemID}`;
  const messageWhatsApp = encodeURIComponent(
    `Bonjour, je suis intéressé par votre annonce sur DIAR NA :\n\n*${titre}*\nPrix : ${Number(prix).toLocaleString()} CFA\n\nLien : ${lienProduit}`
  );

  return (
    <div className="group bg-white rounded-[32px] overflow-hidden shadow-sm hover:shadow-2xl hover:shadow-zinc-200/50 transition-all duration-500 border border-zinc-100 flex flex-col h-full relative">
      
      {/* ZONE IMAGE + LIEN DÉTAIL */}
      <Link href={`/produit/${itemID}`} className="relative aspect-square w-full bg-zinc-50 overflow-hidden block">
        <img 
          src={image} 
          alt={titre} 
          className={`w-full h-full object-cover group-hover:scale-110 transition-transform duration-[1.5s] ease-out ${statut === "vendu" ? "grayscale opacity-50" : ""}`} 
        />
        
        <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-md px-4 py-2 rounded-2xl shadow-sm border border-white/50">
          <span className="text-zinc-900 font-black text-xs md:text-sm italic tracking-tighter">
            {prix ? `${Number(prix).toLocaleString()} CFA` : "PRIX À DISCUTER"}
          </span>
        </div>

        {statut === "vendu" && (
            <div className="absolute inset-0 bg-zinc-900/20 backdrop-blur-[2px] flex items-center justify-center">
                <span className="bg-zinc-900 text-white text-[10px] font-black px-4 py-2 rounded-full uppercase tracking-widest shadow-xl">Vendu</span>
            </div>
        )}

        <button
          type="button"
          onClick={toggleFavori}
          className="absolute top-4 right-4 p-3 rounded-2xl bg-white/80 backdrop-blur-md text-zinc-800 transition-all active:scale-75 shadow-lg z-20 hover:bg-white hover:text-red-500"
        >
          {isMounted && favori ? (
            <BsHeartFill className="text-red-500 scale-110 animate-in zoom-in duration-300" size={18} />
          ) : (
            <BsHeart size={18} strokeWidth={2} />
          )}
        </button>
      </Link>

      {/* CONTENU TEXTE */}
      <div className="p-5 flex flex-col flex-grow">
        <Link href={`/produit/${itemID}`}>
            <h2 className="text-zinc-900 font-black text-sm md:text-base uppercase tracking-tighter leading-tight mb-2 truncate group-hover:text-green-600 transition-colors">
            {titre}
            </h2>
        </Link>
        
        <div className="flex items-center gap-1 text-zinc-400 text-[9px] font-bold uppercase tracking-[0.2em] mb-5">
          <IoLocationOutline size={14} className="text-green-600" />
          <span className="truncate">{localisation}</span>
        </div>

        {whatsapp && statut !== "vendu" ? (
          <a
            href={`https://wa.me/${whatsapp}?text=${messageWhatsApp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-auto w-full flex items-center justify-center gap-3 bg-zinc-900 text-white py-4 rounded-[22px] font-black text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-zinc-100 hover:bg-green-600 active:scale-95 transition-all italic"
          >
            <BsWhatsapp size={16} />
            Acheter
          </a>
        ) : (
            <div className="mt-auto w-full py-4 bg-zinc-50 rounded-[22px] text-center text-zinc-300 font-black text-[10px] uppercase tracking-widest border border-zinc-100">
                Indisponible
            </div>
        )}
      </div>
    </div>
  );
};

export default AnnonceCard;
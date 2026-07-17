"use client";
import React, { useState, useEffect } from "react";
import AnnonceCard from "@/components/AnnonceCard";
import Header from "@/components/Header";
import { HeartOff, ArrowLeft, BookmarkCheck, Sparkles, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";

export default function MesFavoris() {
  const router = useRouter();
  const [favoris, setFavoris] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const rawData = localStorage.getItem("favoris");
    if (rawData) {
      const parsed = JSON.parse(rawData);
      // SÉCURITÉ : On ne garde que les objets qui ont un ID ET un Titre
      // Cela élimine les articles "fantômes"
      const cleanData = parsed.filter(item => (item._id || item.id) && item.titre);
      
      setFavoris(cleanData);
      // On remet la version propre dans le storage
      localStorage.setItem("favoris", JSON.stringify(cleanData));
    }
    setLoading(false);
  }, []);

  const retirerFavori = (id) => {
    const nouveaux = favoris.filter((item) => item.id !== id && item._id !== id);
    setFavoris(nouveaux);
    localStorage.setItem("favoris", JSON.stringify(nouveaux));
    window.dispatchEvent(new Event("storage"));
  };

  // Option pour vider tout si le bug persiste
  const viderTout = () => {
    if(confirm("Voulez-vous vider toute votre sélection ?")) {
      localStorage.removeItem("favoris");
      setFavoris([]);
    }
  };

  return (
    <div className="bg-white min-h-screen pb-24 font-sans antialiased text-zinc-900">
      <Header />
      <main className="max-w-7xl mx-auto pt-32 px-4 sm:px-8">
        
        <div className="flex flex-col mb-12 border-b border-zinc-100 pb-10">
          <button onClick={() => router.push("/")} className="group flex items-center gap-2 text-zinc-400 hover:text-green-600 transition-colors mb-8 font-black text-[10px] uppercase tracking-[0.2em]">
            <ArrowLeft size={14} strokeWidth={4} /> Retour au stock
          </button>
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-5xl font-black tracking-tighter uppercase italic leading-none">
                  Ma <span className="text-green-600">Sélection</span>
                </h1>
                <Sparkles size={24} className="text-yellow-400 fill-yellow-400" />
              </div>
              <p className="text-zinc-400 font-bold text-[10px] uppercase tracking-[0.3em] mt-3 flex items-center gap-2">
                <BookmarkCheck size={14} className="text-green-600" />
                {favoris.length} Pépites enregistrées
              </p>
            </div>

            {favoris.length > 0 && (
              <button 
                onClick={viderTout}
                className="flex items-center gap-2 text-[9px] font-black text-red-400 uppercase tracking-widest bg-red-50 px-4 py-2 rounded-full border border-red-100 hover:bg-red-500 hover:text-white transition-all"
              >
                <Trash2 size={12} /> Vider la liste
              </button>
            )}
          </div>
        </div>

        {/* GRILLE */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
             <div className="aspect-[3/4] bg-zinc-50 animate-pulse rounded-[40px]" />
          </div>
        ) : favoris.length === 0 ? (
          <div className="text-center py-32 bg-zinc-50 rounded-[60px] border-2 border-dashed border-zinc-200 px-10 max-w-2xl mx-auto">
            <HeartOff size={40} className="mx-auto text-zinc-200 mb-8" />
            <h2 className="text-2xl font-black uppercase italic tracking-tighter text-zinc-400 mb-4">Liste vide</h2>
            <button onClick={() => router.push("/")} className="bg-zinc-900 text-white px-10 py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest">
              Parcourir les pépites
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-8">
            {favoris.map((annonce) => (
              <div key={annonce._id || annonce.id} className="group relative">
                <AnnonceCard {...annonce} />
                <button
                  onClick={() => retirerFavori(annonce._id || annonce.id)}
                  className="absolute top-4 right-4 z-30 bg-white/90 backdrop-blur-md text-red-500 p-3 rounded-2xl shadow-xl opacity-0 group-hover:opacity-100 transition-all border border-red-50 hover:bg-red-500 hover:text-white"
                >
                  <HeartOff size={20} strokeWidth={2.5} />
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
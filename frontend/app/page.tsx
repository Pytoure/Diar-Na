"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, Plus, MapPin, RefreshCcw, Sparkles } from "lucide-react";
import AnnonceCard from "../components/AnnonceCard";
import Header from "../components/Header";
import { CAMPUS_LOCATIONS } from "../lib/constants";

// 1. INTERFACE TECHNIQUE (Mise à jour avec localisation)
interface Annonce {
  _id: string;
  titre: string;
  prix: number | string;
  image: string;
  localisation: string; // Remplacement de ville par localisation
  whatsapp: string;
  statut: string;
}

export default function Home() {
  const router = useRouter();
  
  // 2. ÉTATS DU COMPOSANT
  const [annonces, setAnnonces] = useState<Annonce[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>("");
  const [selectedCampus, setSelectedCampus] = useState<string>("TOUT LE CAMPUS");

  // Liste des filtres : On ajoute l'option globale en majuscules pour le style DIAR NA
  const campusFilters = ["TOUT LE CAMPUS", ...CAMPUS_LOCATIONS];

  const fetchAnnonces = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/annonces?t=${Date.now()}`);
      const data = await res.json();
      
      if (Array.isArray(data)) {
        // On ne garde que les produits qui n'ont pas encore été vendus
        const disponibles = data.filter((a: Annonce) => a.statut !== "vendu");
        setAnnonces(disponibles);
      }
    } catch (err) {
      console.error("Erreur de récupération");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnonces();
  }, []);

  // 3. LOGIQUE DE FILTRAGE MULTI-CRITÈRES
  const filteredAnnonces = annonces.filter((a: Annonce) => {
    const matchSearch = a.titre.toLowerCase().includes(search.toLowerCase());
    
    // Normalisation en majuscules pour éviter tout conflit de casse
    const matchCampus = 
      selectedCampus === "TOUT LE CAMPUS" || 
      a.localisation?.toUpperCase() === selectedCampus.toUpperCase();
      
    return matchSearch && matchCampus;
  });

  return (
    <div className="bg-white min-h-screen pb-20 font-sans antialiased text-zinc-900">
      <Header />

      <main className="max-w-7xl mx-auto pt-24 pb-10 px-4 md:px-8">
        
        {/* BARRE DE RECHERCHE DYNAMIQUE */}
        <section className="flex flex-col md:flex-row gap-4 mb-10">
          <div className="relative flex-grow group">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-300 group-focus-within:text-green-600 transition-colors" size={20} />
            <input
              type="text"
              placeholder="Trouvez votre pépite sur le campus..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-16 pr-6 py-6 rounded-[30px] bg-zinc-50 border-2 border-transparent focus:bg-white focus:border-green-100 shadow-sm focus:shadow-xl focus:shadow-green-50/50 text-lg font-bold transition-all outline-none placeholder:text-zinc-300 tracking-tight"
            />
          </div>
          
          <button
            onClick={() => router.push("/ajouter-annonce")}
            className="hidden md:flex bg-zinc-900 hover:bg-green-600 text-white font-black px-12 py-6 rounded-[30px] shadow-2xl shadow-zinc-200 active:scale-95 transition-all items-center justify-center gap-3 text-sm uppercase tracking-[0.2em] italic"
          >
            <Plus size={20} strokeWidth={4} />
            Publier
          </button>
        </section>

        {/* EXPLORATION PAR HUB UNIVERSITAIRE */}
        <div className="mb-12">
          <div className="flex items-center gap-2 mb-5 ml-2">
            <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                <MapPin size={12} className="text-green-600" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400">Proche de Fandène & au-delà</span>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-6 no-scrollbar -mx-4 px-4">
            {campusFilters.map((campus) => (
              <button
                key={campus}
                onClick={() => setSelectedCampus(campus)}
                className={`whitespace-nowrap px-10 py-4 rounded-full text-[11px] font-black uppercase tracking-widest transition-all shadow-sm ${
                  selectedCampus === campus
                    ? "bg-green-600 text-white shadow-lg shadow-green-100 scale-105"
                    : "bg-white text-zinc-400 border border-zinc-100 hover:border-green-200 hover:text-green-600"
                }`}
              >
                {campus}
              </button>
            ))}
          </div>
        </div>

        {/* SECTION TITRE */}
        <div className="mb-10 flex justify-between items-end px-2">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
                <h2 className="text-4xl font-black text-zinc-900 uppercase italic tracking-tighter leading-none">
                  Les <span className="text-green-600">Pépites</span>
                </h2>
                <Sparkles size={20} className="text-yellow-400 fill-yellow-400" />
            </div>
            <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-[0.4em] mt-1">Sélection Économie Étudiante</p>
          </div>
          <button 
            onClick={fetchAnnonces} 
            className="w-12 h-12 flex items-center justify-center text-zinc-400 bg-zinc-50 hover:bg-green-50 hover:text-green-600 rounded-2xl active:rotate-180 transition-all duration-700 border border-zinc-100"
          >
             <RefreshCcw size={18} />
          </button>
        </div>

        {/* GRILLE DE RÉSILIENCE */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-8">
          {loading ? (
            [...Array(8)].map((_, i) => (
              <div key={i} className="bg-zinc-50 rounded-[40px] aspect-[4/5] animate-pulse border border-zinc-100" />
            ))
          ) : filteredAnnonces.length > 0 ? (
            filteredAnnonces.map((annonce) => (
              <AnnonceCard key={annonce._id} {...annonce} />
            ))
          ) : (
            <div className="col-span-full py-32 text-center bg-zinc-50 rounded-[60px] border-2 border-dashed border-zinc-200 mx-auto w-full max-w-2xl px-10">
              <p className="text-zinc-400 text-2xl italic font-black uppercase tracking-tighter mb-4">
                La perle rare n&apos;est pas encore là...
              </p>
              <button 
                onClick={() => {setSearch(""); setSelectedCampus("TOUT LE CAMPUS")}}
                className="text-green-600 font-black text-[10px] uppercase tracking-[0.3em] hover:bg-green-600 hover:text-white px-8 py-4 rounded-full border-2 border-green-600 transition-all"
              >
                Réinitialiser les filtres
              </button>
            </div>
          )}
        </div>
      </main>

      {/* BOUTON FLOTTANT MOBILE */}
      <button 
        onClick={() => router.push("/ajouter-annonce")}
        className="md:hidden fixed bottom-8 right-6 bg-zinc-900 text-white w-16 h-16 rounded-[24px] shadow-2xl z-50 flex items-center justify-center active:scale-90 active:bg-green-600 transition-all border-4 border-white"
      >
        <Plus size={32} strokeWidth={3} />
      </button>

      <style jsx>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
"use client";
import React, { useState, useEffect, FormEvent } from "react";
import { useRouter, useParams } from "next/navigation";
import { BsArrowLeft, BsCheck2Circle, BsGeoAlt, BsTag } from "react-icons/bs";
import Header from "@/components/Header";
import { CAMPUS_LOCATIONS } from "@/lib/constants";

// 1. DÉFINITION DE L'INTERFACE ALIGNÉE SUR LE CAMPUS
interface Annonce {
  _id: string;
  titre: string;
  prix: number | string;
  image: string;
  localisation: string; // Remplacement de ville par localisation
  description?: string;
}

export default function ModifierAnnonce() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [form, setForm] = useState({ titre: "", prix: "", localisation: "", description: "" });
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [updating, setUpdating] = useState<boolean>(false);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const res = await fetch(`/api/annonces?t=${Date.now()}`, { cache: 'no-store' });
        const data: Annonce[] = await res.json();
        
        // Recherche de l'annonce correspondante sur le campus
        const item = data.find((a: Annonce) => a._id === id);

        if (item) {
          setForm({
            titre: item.titre,
            prix: String(item.prix),
            localisation: item.localisation || CAMPUS_LOCATIONS[0],
            description: item.description || "",
          });
          setImage(item.image);
        }
      } catch (err) {
        console.error("Erreur de chargement", err);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchInitialData();
  }, [id]);

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault();
    setUpdating(true);

    try {
      const res = await fetch(`/api/annonces/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          prix: Math.round(Math.abs(Number(form.prix))), 
        }),
      });

      if (res.ok) {
        router.push("/mes-annonces");
        router.refresh(); 
      }
    } catch (err) {
      alert("Erreur lors de la mise à jour");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return (
    <div className="h-screen flex flex-col items-center justify-center gap-4 bg-white font-black animate-pulse text-zinc-300 uppercase tracking-[0.3em]">
        <div className="w-12 h-12 border-4 border-zinc-100 border-t-green-600 rounded-full animate-spin" />
        Synchronisation...
    </div>
  );

  return (
    <div className="bg-white min-h-screen pb-20 font-sans antialiased text-zinc-900">
      <Header />
      
      <main className="max-w-xl mx-auto pt-28 px-4">
        <button 
            onClick={() => router.back()} 
            className="group flex items-center gap-2 text-zinc-400 hover:text-green-600 transition-colors mb-10 font-black text-[10px] uppercase tracking-[0.2em]"
        >
          <BsArrowLeft size={18} strokeWidth={1} className="group-hover:-translate-x-1 transition-transform" /> 
          Annuler l&apos;édition
        </button>

        <div className="mb-10">
            <h1 className="text-4xl font-black text-zinc-900 uppercase italic tracking-tighter leading-none">
                Ajuster la <span className="text-green-600">Pépite</span>
            </h1>
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.3em] mt-3">Mise à jour du stock en temps réel</p>
        </div>

        <form onSubmit={handleUpdate} className="space-y-8">
          <div className="relative aspect-video w-full bg-zinc-50 rounded-[40px] overflow-hidden border border-zinc-100 shadow-inner group">
            {image && <img src={image} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt="Objet" />}
            <div className="absolute inset-0 bg-zinc-900/40 backdrop-blur-[2px] flex items-center justify-center">
                <span className="text-white font-black text-[10px] uppercase tracking-[0.2em] bg-zinc-900/60 px-6 py-3 rounded-2xl border border-white/20">
                    Visuel Verrouillé
                </span>
            </div>
          </div>

          <div className="space-y-5">
            <div className="relative group">
              <BsTag className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-300 group-focus-within:text-green-600 transition-colors" size={18} />
              <input
                type="text"
                value={form.titre}
                required
                className="w-full pl-14 pr-6 py-6 bg-zinc-50 rounded-[28px] border-none font-black uppercase italic tracking-tighter focus:ring-4 focus:ring-green-100 transition-all outline-none"
                onChange={(e) => setForm({ ...form, titre: e.target.value })}
              />
            </div>

            <div className="relative group">
              <span className="absolute left-6 top-1/2 -translate-y-1/2 font-black text-green-600 text-sm italic">CFA</span>
              <input
                type="number"
                value={form.prix}
                required
                className="w-full pl-16 pr-6 py-6 bg-green-50/50 rounded-[28px] border-none font-black text-green-700 text-2xl tracking-tighter focus:ring-4 focus:ring-green-100 transition-all outline-none"
                onChange={(e) => setForm({ ...form, prix: e.target.value })}
              />
            </div>

            {/* SÉLECTEUR DE HUB DE CAMPUS HARMONISÉ */}
            <div className="relative group">
              <BsGeoAlt className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-300 group-focus-within:text-green-600 transition-colors" size={18} />
              <select
                value={form.localisation}
                className="w-full pl-14 pr-10 py-6 bg-zinc-50 rounded-[28px] border-none font-black uppercase tracking-widest focus:ring-4 focus:ring-green-100 transition-all outline-none appearance-none cursor-pointer"
                onChange={(e) => setForm({ ...form, localisation: e.target.value })}
              >
                {CAMPUS_LOCATIONS.map((campus) => (
                  <option key={campus} value={campus}>
                    {campus}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-6 flex items-center text-zinc-400">
                <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                  <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
                </svg>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={updating}
            className={`w-full py-6 rounded-[28px] font-black text-xs uppercase tracking-[0.3em] shadow-2xl transition-all flex items-center justify-center gap-3 italic mt-8 ${
                updating 
                ? "bg-zinc-100 text-zinc-300 cursor-not-allowed shadow-none" 
                : "bg-zinc-900 text-white shadow-zinc-200 active:scale-95 hover:bg-green-600"
            }`}
          >
            {updating ? (
                <div className="w-5 h-5 border-4 border-zinc-400 border-t-white rounded-full animate-spin" />
            ) : (
                <>Appliquer les modifications <BsCheck2Circle size={18} strokeWidth={2} /></>
            )}
          </button>
        </form>
      </main>
    </div>
  );
}
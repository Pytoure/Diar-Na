"use client";
import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { BsWhatsapp, BsArrowLeft, BsShieldCheck, BsFingerprint } from "react-icons/bs";
import { IoLocationOutline } from "react-icons/io5";
import Header from "@/components/Header";

// 1. DÉFINITION DE L'INTERFACE POUR LE PRODUIT
interface Annonce {
  _id: string;
  titre: string;
  prix: number | string;
  image: string;
  ville: string;
  description?: string;
  whatsapp: string;
  statut: string;
}

// 2. TYPAGE DES PROPS DE LA PAGE (Crucial pour Next.js 16)
interface PageProps {
  params: Promise<{ id: string }>;
}

export default function ProduitDetail({ params }: PageProps) {
  // NEXT.JS 16 : On unwrappe les params de manière asynchrone avec use()
  const resolvedParams = use(params);
  const id = resolvedParams.id;

  const [produit, setProduit] = useState<Annonce | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchProduit = async () => {
      try {
        const res = await fetch(`/api/annonces?t=${Date.now()}`, {
          cache: 'no-store'
        });
        const data: Annonce[] = await res.json();
        
        // Recherche sur l'identifiant MongoDB
        const item = data.find((a: Annonce) => a._id === id);
        setProduit(item || null);
      } catch (err) {
        console.error("Erreur Diar Na Sync:", err);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchProduit();
  }, [id]);

  if (loading) return (
    <div className="h-screen flex flex-col items-center justify-center bg-white">
      <div className="w-12 h-12 border-[3px] border-zinc-100 border-t-green-600 rounded-full animate-spin" />
      <span className="mt-4 text-[10px] font-black uppercase tracking-[0.3em] text-zinc-300">Synchronisation...</span>
    </div>
  );

  if (!produit) return (
    <div className="h-screen flex flex-col items-center justify-center gap-6 bg-zinc-50 px-4">
      <p className="font-black uppercase italic text-zinc-300 text-5xl tracking-tighter opacity-50">Introuvable</p>
      <Link href="/" className="bg-zinc-900 text-white px-10 py-5 rounded-3xl font-black uppercase text-[10px] tracking-[0.2em] italic">
        Retourner au marché
      </Link>
    </div>
  );

  const messageWhatsApp = encodeURIComponent(
    `Bonjour, le produit "${produit.titre}" est disponible (${Number(produit.prix).toLocaleString()} CFA).`
  );

  return (
    <div className="bg-white min-h-screen font-sans antialiased text-zinc-900">
      <Header />
      <main className="max-w-6xl mx-auto pt-28 pb-20 px-4 md:px-8">
        <Link href="/" className="group inline-flex items-center gap-3 text-zinc-400 hover:text-green-600 mb-12 transition-all font-black text-[10px] uppercase tracking-[0.2em]">
          <div className="w-10 h-10 rounded-2xl border border-zinc-100 flex items-center justify-center group-hover:border-green-100 group-hover:bg-green-50 transition-all shadow-sm">
            <BsArrowLeft size={16} strokeWidth={1} className="group-hover:-translate-x-1 transition-transform" />
          </div>
          Stock Principal
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
          <div className="lg:col-span-7">
            <div className="relative aspect-square rounded-[50px] overflow-hidden bg-zinc-50 border border-zinc-100 shadow-2xl shadow-zinc-200/30 group">
              <img src={produit.image} alt={produit.titre} className="w-full h-full object-cover" />
              <div className="absolute top-8 left-8">
                <div className="bg-white/90 backdrop-blur-xl px-5 py-3 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl border border-white/50 flex items-center gap-2">
                   <BsFingerprint className="text-green-600" size={16} />
                   ID #{id.slice(-5).toUpperCase()}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col pt-2">
            <div className="flex items-center gap-2 text-green-600 font-black text-[10px] uppercase tracking-[0.4em] mb-6">
              <IoLocationOutline size={20} />
              <span>Sénégal • {produit.ville}</span>
            </div>
            <h1 className="text-5xl md:text-7xl font-black text-zinc-900 mb-8 leading-[0.8] uppercase italic tracking-tighter">
              {produit.titre}
            </h1>
            <div className="mb-12">
              <div className="inline-flex flex-col bg-zinc-50 px-8 py-6 rounded-[35px] border border-zinc-100">
                <span className="text-5xl font-black text-zinc-900 italic tracking-tighter">
                  {Number(produit.prix).toLocaleString()} 
                </span>
                <span className="text-[10px] text-green-600 font-black uppercase tracking-[0.4em] mt-3 ml-1">Francs CFA</span>
              </div>
            </div>
            <a
              href={`https://wa.me/${produit.whatsapp}?text=${messageWhatsApp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-4 bg-green-600 text-white py-8 rounded-[35px] font-black text-xs uppercase tracking-[0.3em] shadow-2xl hover:bg-zinc-900 transition-all italic"
            >
              Négocier sur WhatsApp
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
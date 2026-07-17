"use client";
import React from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, Check, MapPin } from "lucide-react";

interface Annonce {
  _id: string;
  titre: string;
  prix: number | string;
  image: string;
  localisation: string;
  whatsapp: string;
  statut: string;
}

interface StockCardProps {
  annonce: Annonce;
  onMarkSold: (id: string) => void;
  onDeleteRequest: (id: string) => void;
}

export const StockCard: React.FC<StockCardProps> = ({
  annonce,
  onMarkSold,
  onDeleteRequest,
}) => {
  const router = useRouter();

  return (
    <div
      className={`group bg-white rounded-[32px] overflow-hidden border transition-all duration-500 flex flex-col h-full relative ${
        annonce.statut === "vendu"
          ? "border-zinc-100 bg-zinc-50/30 opacity-70 shadow-none"
          : "border-zinc-100 shadow-sm hover:shadow-2xl hover:shadow-zinc-200/40"
      }`}
    >
      {/* ZONE IMAGE */}
      <div className="relative aspect-square w-full bg-zinc-50 overflow-hidden block">
        <img
          src={annonce.image}
          alt={annonce.titre}
          className={`w-full h-full object-cover transition-transform duration-700 ease-out ${
            annonce.statut === "vendu" ? "grayscale opacity-45" : ""
          }`}
        />

        {/* BADGE COMPACT VENDU */}
        {annonce.statut === "vendu" && (
          <div className="absolute inset-0 bg-zinc-900/10 backdrop-blur-[1px] flex items-center justify-center">
            <span className="bg-zinc-900 text-white text-[8px] font-black px-3 py-1.5 rounded-full uppercase tracking-widest shadow-lg">
              Vendu
            </span>
          </div>
        )}

        {/* ACTIONS MINI SUR L'IMAGE (CHIC ET DISCRET) */}
        <div className="absolute top-3 right-3 flex gap-1.5 z-20">
          <button
            type="button"
            onClick={() => router.push(`/modifier-annonce/${annonce._id}`)}
            className="p-2.5 bg-white/80 backdrop-blur-md text-zinc-600 rounded-xl hover:bg-zinc-900 hover:text-white transition-all active:scale-90 shadow-sm"
          >
            <Pencil size={12} strokeWidth={2.5} />
          </button>
          <button
            type="button"
            onClick={() => onDeleteRequest(annonce._id)}
            className="p-2.5 bg-white/80 backdrop-blur-md text-red-500 rounded-xl hover:bg-red-600 hover:text-white transition-all active:scale-90 shadow-sm"
          >
            <Trash2 size={12} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* ZONE CONTENU TEXTE */}
      <div className="p-4 flex flex-col flex-grow">
        <div className="mb-2">
          <h2
            className={`font-black text-xs md:text-sm uppercase tracking-tighter leading-tight truncate ${
              annonce.statut === "vendu" ? "text-zinc-400 line-through" : "text-zinc-900"
            }`}
          >
            {annonce.titre}
          </h2>

          <div className="flex items-center gap-1 text-zinc-400 text-[8px] font-bold uppercase tracking-widest mt-1">
            <MapPin size={10} className={annonce.statut === "vendu" ? "text-zinc-300" : "text-green-600"} />
            <span className="truncate">{annonce.localisation || "Campus"}</span>
          </div>
        </div>

        {/* PRIX */}
        <p
          className={`text-sm md:text-base font-black italic tracking-tight mb-4 mt-auto ${
            annonce.statut === "vendu" ? "text-zinc-400" : "text-zinc-900"
          }`}
        >
          {Number(annonce.prix).toLocaleString()}{" "}
          <span className="text-[9px] not-italic text-zinc-400 font-bold">CFA</span>
        </p>

        {/* BOUTON DE CHANGEMENT DE STATUT INTERNE */}
        <button
          type="button"
          onClick={() => onMarkSold(annonce._id)}
          disabled={annonce.statut === "vendu"}
          className={`w-full py-3.5 rounded-[18px] font-black text-[9px] uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-2 italic ${
            annonce.statut === "vendu"
              ? "bg-zinc-100 text-zinc-400 cursor-default border border-zinc-200/50"
              : "bg-zinc-900 text-white shadow-xl shadow-zinc-100 active:scale-[0.97] hover:bg-green-600"
          }`}
        >
          {annonce.statut === "vendu" ? (
            <>
              Vendu <Check size={12} strokeWidth={4} className="text-green-600" />
            </>
          ) : (
            <>Marquer vendu</>
          )}
        </button>
      </div>
    </div>
  );
};
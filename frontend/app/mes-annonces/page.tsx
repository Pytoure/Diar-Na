"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Header from "../../components/Header";
import { Plus, Pencil, Trash2, Check, PackageOpen, AlertCircle, MapPin } from "lucide-react";

interface Annonce {
  _id: string;
  titre: string;
  prix: number | string;
  image: string;
  localisation: string; // Uniformisé : 'localisation' au lieu de 'ville' pour matcher le reste du projet
  whatsapp: string;
  statut: string;
}

export default function MesAnnonces() {
  const router = useRouter();
  const [annonces, setAnnonces] = useState<Annonce[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const fetchMyAnnonces = useCallback(async () => {
    const savedUser = localStorage.getItem("user_session");
    if (!savedUser) return router.push("/connexion");
    const user = JSON.parse(savedUser);

    try {
      const res = await fetch(`/api/annonces?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { 
          'Pragma': 'no-cache',
          'Cache-Control': 'no-cache'
        }
      });
      const data: Annonce[] = await res.json();
      
      const mine = data.filter((a: Annonce) => a.whatsapp === user.tel);
      setAnnonces(mine);
    } catch (err) {
      console.error("Erreur de synchronisation.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchMyAnnonces();
  }, [fetchMyAnnonces]);

  const handleMarkSold = async (id: string) => {
    setAnnonces(prev => prev.map((a: Annonce) => 
      a._id === id ? { ...a, statut: "vendu" } : a
    ));

    try {
      const res = await fetch(`/api/annonces/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statut: "vendu" }),
      });

      if (!res.ok) throw new Error("Erreur serveur");
      router.refresh(); 
    } catch (error) {
      fetchMyAnnonces();
      alert("Échec de la mise à jour.");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      const res = await fetch(`/api/annonces/${deleteId}`, { method: "DELETE" });
      if (res.ok) {
        setAnnonces(prev => prev.filter((a: Annonce) => a._id !== deleteId));
        setDeleteId(null);
        router.refresh();
      }
    } catch (error) {
      console.error("Erreur lors de la suppression.");
    }
  };

  return (
    <div className="bg-white min-h-screen pb-24 font-sans antialiased text-zinc-900">
      <Header />
      
      <main className="max-w-md mx-auto pt-28 px-4">
        
        {/* EN-TÊTE UNIFORMISÉ */}
        <div className="flex items-center justify-between mb-10">
          <div className="flex flex-col">
            <h1 className="text-xl font-black uppercase italic tracking-tighter leading-none">
              Mon <span className="text-green-600">Stock</span>
            </h1>
            <span className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest mt-1">
              {annonces.length} {annonces.length > 1 ? "pépites en ligne" : "pépite en ligne"}
            </span>
          </div>
          <button 
            type="button"
            onClick={() => router.push("/ajouter-annonce")}
            className="w-12 h-12 bg-zinc-900 text-white rounded-2xl flex items-center justify-center shadow-xl shadow-zinc-100 hover:bg-green-600 active:scale-90 transition-all"
          >
            <Plus size={20} strokeWidth={3} />
          </button>
        </div>

        {/* LISTING PREMIUM */}
        <div className="space-y-5">
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-36 bg-zinc-50 rounded-[32px] animate-pulse border border-zinc-100" />
              ))}
            </div>
          ) : annonces.length > 0 ? (
            annonces.map((a) => (
              <div 
                key={a._id} 
                className={`bg-white rounded-[32px] p-4 border transition-all duration-500 relative flex flex-col ${
                  a.statut === "vendu" 
                  ? "border-zinc-100 bg-zinc-50/50 opacity-60 shadow-none" 
                  : "border-zinc-100 shadow-sm hover:shadow-2xl hover:shadow-zinc-200/40"
                }`}
              >
                <div className="flex gap-4">
                  {/* ZONE IMAGE */}
                  <div className="relative w-20 h-20 shrink-0 overflow-hidden rounded-[22px] bg-zinc-50 border border-zinc-100">
                    <img 
                      src={a.image} 
                      className={`w-full h-full object-cover transition-transform duration-700 ${a.statut === "vendu" ? "grayscale opacity-40" : ""}`} 
                      alt={a.titre} 
                    />
                  </div>

                  {/* ZONE TEXTE */}
                  <div className="flex flex-col justify-between flex-grow min-w-0 py-0.5">
                    <div>
                      <h2 className={`text-sm font-black uppercase tracking-tighter truncate leading-tight ${a.statut === "vendu" ? "text-zinc-400 line-through" : "text-zinc-900"}`}>
                        {a.titre}
                      </h2>
                      <div className="flex items-center gap-1 text-zinc-400 text-[8px] font-bold uppercase tracking-widest mt-1">
                        <MapPin size={10} className={a.statut === "vendu" ? "text-zinc-300" : "text-green-600"} />
                        <span className="truncate">{a.localisation || "Campus"}</span>
                      </div>
                    </div>
                    
                    <p className={`text-base font-black italic tracking-tight ${a.statut === "vendu" ? "text-zinc-400" : "text-zinc-900"}`}>
                      {Number(a.prix).toLocaleString()} <span className="text-[9px] not-italic text-zinc-400 font-bold">CFA</span>
                    </p>
                  </div>

                  {/* BOUTONS ACTIONS VERTICAUX - DESIGN MINI CHIC */}
                  <div className="flex flex-col gap-1.5 justify-center">
                    <button 
                      type="button"
                      onClick={() => router.push(`/modifier-annonce/${a._id}`)}
                      className="p-2.5 bg-zinc-50 text-zinc-600 rounded-xl hover:bg-zinc-900 hover:text-white transition-all active:scale-90 border border-zinc-100 shadow-sm"
                    >
                      <Pencil size={14} />
                    </button>
                    <button 
                      type="button"
                      onClick={() => setDeleteId(a._id)}
                      className="p-2.5 bg-zinc-50 text-red-500 rounded-xl hover:bg-red-600 hover:text-white transition-all active:scale-90 border border-zinc-100 shadow-sm"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* BOUTON DE CHANGEMENT DE STATUT INTERNE */}
                <button 
                  type="button"
                  onClick={() => handleMarkSold(a._id)}
                  disabled={a.statut === "vendu"}
                  className={`w-full mt-4 py-3.5 rounded-[20px] font-black text-[9px] uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-2 italic ${
                    a.statut === "vendu" 
                    ? "bg-zinc-100 text-zinc-400 cursor-default border border-zinc-200/50" 
                    : "bg-zinc-900 text-white shadow-xl shadow-zinc-100 active:scale-[0.97] hover:bg-green-600"
                  }`}
                >
                  {a.statut === "vendu" ? (
                    <>Vendu <Check size={12} strokeWidth={4} className="text-green-600" /></>
                  ) : (
                    <>Marquer comme vendu</>
                  )}
                </button>
              </div>
            ))
          ) : (
            /* ÉTAT VIDE DESIGN */
            <div className="text-center py-20 bg-zinc-50 rounded-[40px] border-4 border-dashed border-zinc-100/80 px-6">
              <div className="w-16 h-16 bg-white rounded-3xl flex items-center justify-center mx-auto shadow-sm text-zinc-300 mb-4">
                <PackageOpen size={28} />
              </div>
              <p className="text-zinc-400 font-black uppercase text-[10px] tracking-widest leading-relaxed italic">
                Votre inventaire est vide
              </p>
              <span className="block text-[8px] font-bold text-zinc-300 uppercase mt-1 tracking-tighter">Prêt à accueillir vos pépites</span>
            </div>
          )}
        </div>

        {/* MODAL DE CONFIRMATION DE SUPPRESSION FLUIDE ET REFLÉTANT LE THEME */}
        {deleteId && (
          <div className="fixed inset-0 bg-zinc-900/40 backdrop-blur-md z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-[40px] p-8 w-full max-w-xs text-center shadow-2xl border border-zinc-100 animate-in zoom-in-95 duration-200">
              <div className="w-14 h-14 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-red-100">
                <AlertCircle size={24} strokeWidth={3} />
              </div>
              <h3 className="text-lg font-black uppercase italic tracking-tighter mb-1">Supprimer l&apos;article ?</h3>
              <p className="text-zinc-400 text-[8px] font-bold uppercase tracking-widest mb-6">Cette action est définitive</p>
              
              <div className="flex gap-2">
                <button 
                  type="button" 
                  onClick={() => setDeleteId(null)} 
                  className="flex-1 py-4 bg-zinc-50 hover:bg-zinc-100 transition-colors rounded-[18px] font-black text-[9px] uppercase tracking-widest text-zinc-400 border border-zinc-100"
                >
                  Retour
                </button>
                <button 
                  type="button" 
                  onClick={handleDelete} 
                  className="flex-1 py-4 bg-red-600 hover:bg-red-700 transition-colors rounded-[18px] font-black text-[9px] uppercase tracking-widest text-white shadow-lg shadow-red-100"
                >
                  Effacer
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
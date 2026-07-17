"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Header from "../../components/Header";
import { Plus, Pencil, Trash2, Check, PackageOpen, AlertCircle } from "lucide-react";

// 1. DÉFINITION DE L'INTERFACE POUR TES ANNONCES
interface Annonce {
  _id: string;
  titre: string;
  prix: number | string;
  image: string;
  ville: string;
  whatsapp: string;
  statut: string;
}

export default function MesAnnonces() {
  const router = useRouter();
  // On spécifie que le state est un tableau d'Annonce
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
      
      // TYPAGE : 'a' est maintenant reconnu comme une 'Annonce'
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
    // Mise à jour optimiste avec typage explicite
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
    <div className="bg-zinc-50 min-h-screen pb-24 font-sans antialiased text-zinc-900">
      <Header />
      
      <main className="max-w-xl mx-auto pt-24 px-4">
        
        {/* HEADER SECTION */}
        <div className="flex items-center justify-between mb-8 px-2">
          <div>
            <h1 className="text-3xl font-black tracking-tighter uppercase italic leading-none">
              Mon <span className="text-blue-600">Stock</span>
            </h1>
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] mt-1">
              {annonces.length} Articles en ligne
            </p>
          </div>
          <button 
            onClick={() => router.push("/ajouter-annonce")}
            className="w-12 h-12 bg-zinc-900 text-white rounded-2xl flex items-center justify-center shadow-lg active:scale-90 transition-transform"
          >
            <Plus size={24} strokeWidth={3} />
          </button>
        </div>

        {/* LISTING */}
        <div className="space-y-4">
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-32 bg-white rounded-[30px] animate-pulse border border-zinc-100" />
              ))}
            </div>
          ) : annonces.length > 0 ? (
            annonces.map((a) => (
              <div 
                key={a._id} 
                className={`bg-white rounded-[32px] p-3 border transition-all duration-500 ${
                  a.statut === "vendu" 
                  ? "border-transparent bg-zinc-100 opacity-80" 
                  : "border-zinc-100 shadow-sm hover:shadow-md shadow-zinc-200"
                }`}
              >
                <div className="flex gap-4">
                  {/* IMAGE */}
                  <div className="relative w-24 h-24 shrink-0 overflow-hidden rounded-[24px] bg-zinc-50 shadow-inner">
                    <img 
                      src={a.image} 
                      className={`w-full h-full object-cover transition-all duration-700 ${a.statut === "vendu" ? "grayscale opacity-30 scale-105" : ""}`} 
                      alt={a.titre} 
                    />
                    {a.statut === "vendu" && (
                      <div className="absolute inset-0 flex items-center justify-center bg-zinc-900/10 backdrop-blur-[2px]">
                        <span className="bg-zinc-900 text-white text-[8px] font-black px-2 py-1 rounded-full uppercase tracking-tighter">Vendu</span>
                      </div>
                    )}
                  </div>

                  {/* CONTENT */}
                  <div className="flex flex-col justify-center flex-grow min-w-0">
                    <h2 className={`text-base font-black uppercase tracking-tighter truncate ${a.statut === "vendu" ? "text-zinc-400 line-through" : "text-zinc-900"}`}>
                      {a.titre}
                    </h2>
                    <p className={`text-lg font-black italic ${a.statut === "vendu" ? "text-zinc-300" : "text-blue-600"}`}>
                      {Number(a.prix).toLocaleString()} <span className="text-[10px] not-italic text-zinc-400">CFA</span>
                    </p>
                    <div className="flex items-center gap-1 mt-1">
                        <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">📍 {a.ville}</span>
                    </div>
                  </div>

                  {/* ACTIONS */}
                  <div className="flex flex-col gap-2">
                    <button 
                      onClick={() => setDeleteId(a._id)}
                      className="p-3 bg-red-50 text-red-500 rounded-2xl active:bg-red-500 active:text-white transition-all shadow-sm"
                    >
                      <Trash2 size={18} />
                    </button>
                    <button 
                      onClick={() => router.push(`/modifier-annonce/${a._id}`)}
                      className="p-3 bg-zinc-100 text-zinc-600 rounded-2xl active:bg-zinc-900 active:text-white transition-all shadow-sm"
                    >
                      <Pencil size={18} />
                    </button>
                  </div>
                </div>

                <button 
                  onClick={() => handleMarkSold(a._id)}
                  disabled={a.statut === "vendu"}
                  className={`w-full mt-3 py-4 rounded-[20px] font-black text-[10px] uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-2 ${
                    a.statut === "vendu" 
                    ? "bg-zinc-900 text-white opacity-100 cursor-default" 
                    : "bg-blue-600 text-white shadow-xl shadow-blue-100 active:scale-95 hover:bg-blue-700"
                  }`}
                >
                  {a.statut === "vendu" ? (
                    <>Vendu avec succès <Check size={14} strokeWidth={4} /></>
                  ) : (
                    <>Marquer comme vendu</>
                  )}
                </button>
              </div>
            ))
          ) : (
            <div className="text-center py-20 bg-white rounded-[40px] border-2 border-dashed border-zinc-100">
              <PackageOpen size={48} className="mx-auto text-zinc-200 mb-4" />
              <p className="text-zinc-400 font-bold uppercase text-[10px] tracking-widest px-10 leading-relaxed italic">
                Votre inventaire est vide
              </p>
            </div>
          )}
        </div>

        {/* MODAL SUPPRESSION */}
        {deleteId && (
          <div className="fixed inset-0 bg-zinc-900/80 backdrop-blur-md z-[100] flex items-end sm:items-center justify-center p-4">
            <div className="bg-white rounded-[40px] p-8 w-full max-w-sm text-center shadow-2xl animate-in slide-in-from-bottom-10">
              <div className="w-16 h-16 bg-red-50 text-red-600 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <AlertCircle size={32} strokeWidth={3} />
              </div>
              <h3 className="text-xl font-black uppercase italic tracking-tighter mb-2 underline decoration-red-200">Supprimer ?</h3>
              <p className="text-zinc-400 text-[10px] font-bold uppercase tracking-widest mb-8">Action définitive sur le serveur</p>
              
              <div className="flex gap-3">
                <button onClick={() => setDeleteId(null)} className="flex-1 py-5 bg-zinc-50 rounded-[22px] font-black text-[10px] uppercase tracking-widest text-zinc-400">
                  Annuler
                </button>
                <button onClick={handleDelete} className="flex-1 py-5 bg-red-600 rounded-[22px] font-black text-[10px] uppercase tracking-widest text-white shadow-xl shadow-red-100">
                  Confirmer
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
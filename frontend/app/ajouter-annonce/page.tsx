"use client";
import { useState, useEffect, ChangeEvent, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BsCamera, BsArrowLeft, BsCheck2Circle, BsGeoAlt, BsTag } from "react-icons/bs";
import Header from "../../components/Header";
import { CAMPUS_LOCATIONS } from "../../lib/constants";

interface UserSession {
  nom: string;
  tel: string;
}

export default function AjouterAnnonce() {
  const router = useRouter();
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState<boolean>(true); // AJOUT : État de chargement initial
  const [image, setImage] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  
  const [form, setForm] = useState({ 
    titre: "", 
    prix: "", 
    localisation: CAMPUS_LOCATIONS[0] || "CAMPUS POLYTECH" 
  });

useEffect(() => {
    const savedUser = localStorage.getItem("user_session");
    
    // On repousse la mise à jour à la prochaine boucle d'événement
    setTimeout(() => {
      if (!savedUser) {
        router.push("/connexion");
      } else {
        setUser(JSON.parse(savedUser));
      }
      setLoading(false);
    }, 0);
  }, [router]);

  // COMPRESSEUR D'IMAGE
  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event: ProgressEvent<FileReader>) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const MAX_WIDTH = 800;
          const scaleSize = MAX_WIDTH / img.width;
          canvas.width = MAX_WIDTH;
          canvas.height = img.height * scaleSize;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
            resolve(dataUrl);
          }
        };
      };
    });
  };

  // CHANGEMENT D'IMAGE
  const handleImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const compressed = await compressImage(file);
      setImage(compressed);
    }
  };

  // SOUMISSION DE L'ANNONCE
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!image || isUploading || !user) return;

    setIsUploading(true);
    setUploadProgress(10);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/annonces");
    xhr.setRequestHeader("Content-Type", "application/json");

    xhr.upload.onprogress = (event: ProgressEvent) => {
      if (event.lengthComputable) {
        const progress = Math.round((event.loaded / event.total) * 100);
        setUploadProgress(progress);
      }
    };

    xhr.onload = () => {
      if (xhr.status === 201) {
        setUploadProgress(100);
        setTimeout(() => router.push("/"), 800);
      } else {
        setIsUploading(false);
        alert("Erreur critique de publication");
      }
    };

const payload = JSON.stringify({
      titre: form.titre,
      prix: Math.round(Math.abs(Number(form.prix))),
      localisation: form.localisation,
      image,
      whatsapp: user.tel,
      vendeur: user.nom, // CORRECTION : 'vendeur' au lieu de 'vendedor'
      description: ""    // CORRECTION : On envoie une chaîne vide par défaut si non gérée dans le formulaire
    });

    xhr.send(payload);
  };

  // CORRECTION : On attend que le chargement soit fini. 
  // Si pas d'utilisateur après le chargement, on bloque l'UI le temps de la redirection.
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-10 h-10 border-[5px] border-zinc-100 border-t-zinc-950 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="bg-white min-h-screen pb-20 font-sans antialiased text-zinc-900">
      <Header />
      <main className="pt-28 px-4 max-w-md mx-auto">
        <div className="flex items-center justify-between mb-8">
          <button type="button" onClick={() => router.back()} className="w-12 h-12 flex items-center justify-center bg-zinc-50 rounded-2xl active:scale-90 transition-all border border-zinc-100">
            <BsArrowLeft size={20} />
          </button>
          <div className="flex flex-col items-center">
            <h1 className="text-xl font-black uppercase italic tracking-tighter leading-none">Nouvelle Pépite</h1>
            <span className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest mt-1">Étape unique de publication</span>
          </div>
          <div className="w-12"></div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <label className="group block relative aspect-square w-full bg-zinc-50 border-4 border-dashed border-zinc-100 rounded-[45px] overflow-hidden active:scale-[0.98] transition-all cursor-pointer shadow-inner">
            {image ? (
              <img src={image} className="w-full h-full object-cover animate-in fade-in duration-500" alt="preview" />
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-zinc-300">
                <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center shadow-sm group-hover:bg-green-50 group-hover:text-green-600 transition-colors">
                    <BsCamera size={32} />
                </div>
                <div className="text-center">
                    <span className="block font-black text-[10px] tracking-widest uppercase text-zinc-400">Ajouter l&apos;image</span>
                    <span className="block text-[8px] font-bold text-zinc-300 uppercase mt-1 tracking-tighter italic">Optimisée par Diar na</span>
                </div>
              </div>
            )}
            <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
          </label>

          <div className="space-y-4">
            <div className="relative">
                <BsTag className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-300" size={18} />
                <input
                  type="text"
                  placeholder="TITRE DE L'ANNONCE"
                  required
                  value={form.titre}
                  className="w-full pl-14 pr-6 py-6 bg-zinc-50 rounded-[28px] border-none focus:ring-4 focus:ring-green-100 text-sm font-black uppercase tracking-tight transition-all outline-none"
                  onChange={(e) => setForm({ ...form, titre: e.target.value })}
                />
            </div>

            <div className="relative">
              <span className="absolute left-6 top-1/2 -translate-y-1/2 font-black text-green-600 text-sm italic">CFA</span>
              <input
                type="number"
                inputMode="numeric"
                placeholder="0"
                required
                value={form.prix}
                className="w-full pl-16 pr-6 py-6 bg-green-50/50 rounded-[28px] border-none focus:ring-4 focus:ring-green-100 text-2xl font-black text-green-700 placeholder:text-green-200 transition-all outline-none"
                onChange={(e) => setForm({ ...form, prix: e.target.value })}
              />
            </div>

            <div className="relative">
              <BsGeoAlt className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-300" size={18} />
              <select
                value={form.localisation}
                className="w-full pl-14 pr-10 py-6 bg-zinc-50 rounded-[28px] border-none focus:ring-4 focus:ring-green-100 text-sm font-black uppercase tracking-widest transition-all outline-none appearance-none cursor-pointer"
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

          <div className="pt-4">
            {!isUploading ? (
              <button
                type="submit"
                disabled={!image}
                className={`w-full py-6 rounded-[28px] font-black text-xs uppercase tracking-[0.3em] shadow-xl transition-all flex items-center justify-center gap-3 italic ${
                  !image 
                  ? "bg-zinc-100 text-zinc-300 cursor-not-allowed shadow-none" 
                  : "bg-zinc-900 text-white shadow-zinc-200 active:scale-95 hover:bg-green-600"
                }`}
              >
                Lancer la vente
              </button>
            ) : (
              <div className="relative w-full h-24 bg-green-50 rounded-[30px] border border-green-100 flex items-center px-8 overflow-hidden">
                <div 
                  className="absolute left-0 top-0 h-full bg-green-500 transition-all duration-300 ease-out opacity-10"
                  style={{ width: `${uploadProgress}%` }}
                />
                
                <div className="flex justify-between items-center w-full z-10">
                  <div className="flex flex-col">
                    <span className="text-green-600 font-black text-4xl italic tracking-tighter leading-none">{uploadProgress}%</span>
                    <span className="text-[9px] font-bold text-green-400 uppercase tracking-[0.2em] mt-1">Transfert sécurisé...</span>
                  </div>
                  {uploadProgress === 100 ? (
                    <BsCheck2Circle size={44} className="text-green-500 animate-in zoom-in duration-500" />
                  ) : (
                    <div className="w-10 h-10 border-[5px] border-green-100 border-t-green-600 rounded-full animate-spin" />
                  )}
                </div>
              </div>
            )}
          </div>
       </form>
      </main>
    </div>
  );
}
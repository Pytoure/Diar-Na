"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { 
  BsBox, 
  BsHeart, 
  BsBoxArrowRight, 
  BsPersonCircle, 
  BsChevronRight,
  BsShieldCheck,
  BsGraphUpArrow,
  BsWallet2
} from "react-icons/bs";
import Header from "../../components/Header";

export default function MonCompte() {
  const [user, setUser] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    const savedUser = localStorage.getItem("user_session");
    if (!savedUser) {
      router.push("/connexion");
    } else {
      setUser(JSON.parse(savedUser));
    }
  }, [router]);

  if (!user) return null;

  return (
    <div className="bg-zinc-50 min-h-screen font-sans antialiased text-zinc-900">
      <Header />
      
      <main className="max-w-xl mx-auto pt-28 px-4 pb-24">
        
        {/* PROFIL CARD - L'IDENTITÉ DU CEO */}
        <div className="relative overflow-hidden mb-8 bg-zinc-900 p-8 rounded-[40px] shadow-2xl text-white">
          {/* Aura lumineuse en arrière-plan */}
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-green-500/20 blur-[80px] rounded-full" />
          
          <div className="relative z-10 flex flex-col items-center">
            <div className="w-24 h-24 bg-white/10 backdrop-blur-md text-green-400 rounded-full flex items-center justify-center mb-4 border border-white/20 shadow-xl">
              <BsPersonCircle size={60} />
            </div>
            <h1 className="text-2xl font-black uppercase tracking-tighter italic">
              {user.nom}
            </h1>
            <div className="flex items-center gap-2 mt-1">
                <BsShieldCheck className="text-green-500" />
                <p className="text-zinc-400 font-bold text-[10px] uppercase tracking-widest">Membre Vérifié Diar na</p>
            </div>
          </div>
        </div>

        {/* SECTION CASH-FLOW (Visualisation) */}
        <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="bg-white p-6 rounded-[32px] border border-zinc-100 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                    <BsWallet2 className="text-green-600" size={14} />
                    <span className="text-[10px] font-black uppercase text-zinc-400 tracking-widest">Mon Stock</span>
                </div>
                <p className="text-xl font-black text-zinc-900 italic tracking-tighter">Actif</p>
            </div>
            <div className="bg-white p-6 rounded-[32px] border border-zinc-100 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                    <BsGraphUpArrow className="text-blue-600" size={14} />
                    <span className="text-[10px] font-black uppercase text-zinc-400 tracking-widest">Visibilité</span>
                </div>
                <p className="text-xl font-black text-zinc-900 italic tracking-tighter">Haut Niveau</p>
            </div>
        </div>

        {/* MENU DE NAVIGATION - INDUSTRIEL */}
        <div className="flex flex-col gap-3">
          <MenuButton 
            icon={<BsBox size={20} className="text-green-600"/>} 
            label="Gérer mon Stock" 
            sub="Modifier ou marquer comme vendu"
            onClick={() => router.push("/mes-annonces")} 
          />
          <MenuButton 
            icon={<BsHeart size={20} className="text-red-500"/>} 
            label="Mes Favoris" 
            sub="Pépites enregistrées"
            onClick={() => router.push("/mes-favoris")} 
          />
          
          <div className="my-4 h-[1px] bg-zinc-100 mx-6" />

          {/* BOUTON DECONNEXION */}
          <button 
            onClick={() => {
              localStorage.removeItem("user_session");
              router.push("/");
              window.location.reload();
            }}
            className="group flex items-center justify-between p-6 bg-white rounded-[32px] border border-red-50 hover:bg-red-50 transition-all duration-300 active:scale-95"
          >
            <div className="flex items-center gap-4">
                <div className="p-3 bg-red-50 group-hover:bg-white rounded-2xl text-red-600 transition-colors">
                    <BsBoxArrowRight size={22} />
                </div>
                <div className="flex flex-col items-start">
                    <span className="font-black text-red-600 text-sm uppercase tracking-widest italic">Déconnexion</span>
                    <span className="text-[10px] font-bold text-red-300 uppercase tracking-widest mt-0.5">Quitter la session actuelle</span>
                </div>
            </div>
          </button>
        </div>

        {/* FOOTER MENTOR */}
        <p className="mt-12 text-center text-[9px] font-black text-zinc-300 uppercase tracking-[0.4em] px-10 leading-relaxed">
            Diar na Premium — Bâtir l&apos;influence par la résilience
        </p>

      </main>
    </div>
  );
}

// Composant interne pour les boutons du menu (Style Pro)
function MenuButton({ icon, label, sub, onClick }: { icon: any, label: string, sub: string, onClick: () => void }) {
  return (
    <button 
      onClick={onClick} 
      className="flex items-center justify-between p-5 bg-white rounded-[32px] shadow-sm hover:shadow-xl hover:shadow-green-500/5 transition-all duration-300 border border-zinc-100 active:scale-[0.98] group"
    >
      <div className="flex items-center gap-4">
        <div className="p-4 bg-zinc-50 group-hover:bg-green-50 rounded-2xl transition-colors">
            {icon}
        </div>
        <div className="flex flex-col items-start">
            <span className="font-black text-zinc-900 text-base uppercase tracking-tighter italic leading-none">{label}</span>
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-1.5">{sub}</span>
        </div>
      </div>
      <div className="w-10 h-10 rounded-full bg-zinc-50 flex items-center justify-center group-hover:translate-x-1 transition-transform">
        <BsChevronRight size={14} className="text-zinc-300 group-hover:text-green-600" />
      </div>
    </button>
  );
}
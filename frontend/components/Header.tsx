"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import { Menu, X, PlusCircle, Heart, User, Package } from "lucide-react";

export default function Header() {
  const [open, setOpen] = useState(false);
  const [isLogged, setIsLogged] = useState(false);

  useEffect(() => {
    const savedUser = localStorage.getItem("user_session");
    setIsLogged(!!savedUser);
  }, []);

  return (
    <header className="fixed top-0 left-0 w-full z-50 bg-white/95 backdrop-blur-xl border-b border-zinc-100 shadow-sm">
      <div className="flex items-center justify-between w-full px-4 h-20 max-w-7xl mx-auto">
        
        {/* LOGO DIAR NA AVEC EFFET TALISMAN */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="relative w-12 h-12 flex items-center justify-center">
            {/* Aura lumineuse derrière le trèfle */}
            <div className="absolute inset-0 bg-green-400/20 blur-xl rounded-full group-hover:bg-green-400/40 transition-all duration-700" />
            
            <div className="relative w-11 h-11 overflow-hidden rounded-2xl shadow-lg border border-white group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 bg-white">
              <Image 
                src="/logo.png" 
                alt="Diar Na Logo" 
                fill
                className="object-cover p-1"
                priority 
              />
            </div>
          </div>
          <div className="flex flex-col">
            <h1 className="text-xl font-black tracking-tighter text-zinc-900 uppercase italic leading-none">
              Diar <span className="text-green-600">na</span>
            </h1>
            <span className="text-[8px] font-bold text-zinc-400 uppercase tracking-[0.2em] mt-0.5">
              Premium Marketplace
            </span>
          </div>
        </Link>

        {/* ACTIONS DROITE */}
        <div className="flex items-center gap-2 md:gap-8">
          
          {/* NAV DESKTOP */}
          <nav className="hidden md:flex items-center gap-8 text-[11px] font-black uppercase tracking-widest text-zinc-400">
            <Link href="/mes-favoris" className="hover:text-red-500 transition-colors flex items-center gap-2">
              <Heart size={16} strokeWidth={3}/> Favoris
            </Link>
            {isLogged && (
              <Link href="/mes-annonces" className="hover:text-blue-600 transition-colors flex items-center gap-2">
                <Package size={16} strokeWidth={3}/> Stock
              </Link>
            )}
          </nav>

          <div className="h-8 w-[1px] bg-zinc-100 hidden md:block" />

          {/* COMPTE & VENDRE */}
          <div className="flex items-center gap-2">
            <Link 
              href={isLogged ? "/mon-compte" : "/connexion"} 
              className={`flex items-center justify-center w-10 h-10 rounded-xl transition-all ${
                isLogged ? "bg-zinc-900 text-white shadow-lg" : "bg-zinc-50 text-zinc-400 hover:bg-zinc-100"
              }`}
            >
              <User size={20} strokeWidth={2.5} />
            </Link>

            <Link 
              href="/ajouter-annonce" 
              className="hidden md:flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-green-700 transition shadow-xl shadow-green-100 active:scale-95"
            >
              <PlusCircle size={16} strokeWidth={3} /> Vendre
            </Link>

            <button 
              onClick={() => setOpen(!open)} 
              className="md:hidden w-10 h-10 flex items-center justify-center text-zinc-900 bg-zinc-50 rounded-xl active:scale-90 transition-all"
            >
              {open ? <X size={24} strokeWidth={3} /> : <Menu size={24} strokeWidth={3} />}
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE MENU - DESIGN RESILIENCE */}
      {open && (
        <div className="md:hidden absolute top-20 left-0 w-full bg-white border-b shadow-2xl p-6 flex flex-col gap-8 animate-in slide-in-from-top-4 duration-500">
          
          <div className="space-y-1">
            <p className="text-[9px] font-black text-zinc-300 uppercase tracking-[0.3em] mb-4 ml-2 text-center">Tableau de bord</p>
            
            <MenuLink href="/mes-favoris" icon={<Heart size={22} strokeWidth={2.5}/>} label="Ma Sélection" onClick={() => setOpen(false)} />
            
            {isLogged ? (
               <div className="bg-zinc-50 rounded-[32px] p-2 mt-2">
                 <MenuLink href="/mes-annonces" icon={<Package size={22} strokeWidth={2.5}/>} label="Mon Stock" onClick={() => setOpen(false)} color="text-green-600" />
                 <MenuLink href="/mon-compte" icon={<User size={22} strokeWidth={2.5}/>} label="Paramètres Profil" onClick={() => setOpen(false)} />
               </div>
            ) : (
               <div className="grid grid-cols-2 gap-2 mt-2">
                 <Link href="/connexion" onClick={() => setOpen(false)} className="py-4 bg-zinc-50 rounded-2xl text-center font-black text-[10px] uppercase tracking-widest text-zinc-900">Connexion</Link>
                 <Link href="/inscription" onClick={() => setOpen(false)} className="py-4 bg-zinc-900 rounded-2xl text-center font-black text-[10px] uppercase tracking-widest text-white">Rejoindre</Link>
               </div>
            )}
          </div>

          <Link 
            href="/ajouter-annonce" 
            onClick={() => setOpen(false)}
            className="bg-green-600 text-white text-center py-5 rounded-[22px] font-black text-xs uppercase tracking-[0.2em] shadow-2xl shadow-green-100 flex items-center justify-center gap-3 active:scale-95 transition-all"
          >
            <PlusCircle size={20} strokeWidth={3} />
            Publier une pépite
          </Link>
        </div>
      )}
    </header>
  );
}

// --- TYPAGE ET COMPOSANT HELPER ---

interface MenuLinkProps {
  href: string;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  color?: string;
}

function MenuLink({ href, icon, label, onClick, color = "text-zinc-900" }: MenuLinkProps) {
  return (
    <Link 
      href={href} 
      onClick={onClick} 
      className={`flex items-center gap-4 py-4 px-4 font-black text-sm uppercase tracking-tighter ${color} active:bg-white active:shadow-sm rounded-2xl transition-all`}
    >
      <span className="text-zinc-300">{icon}</span>
      {label}
    </Link>
  );
}
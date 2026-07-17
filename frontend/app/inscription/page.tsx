"use client";
import { useState, FormEvent, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { BsPhone, BsLock, BsPerson, BsArrowRight, BsEye, BsEyeSlash, BsStars } from "react-icons/bs";
import Header from "../../components/Header";
import Link from "next/link";

export default function Inscription() {
  const router = useRouter();
  const [form, setForm] = useState({ nom: "", tel: "", pass: "" });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleInscription = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          nom: form.nom, 
          tel: form.tel, 
          password: form.pass 
        }),
      });

      const data = await res.json();

      if (res.ok) {
        // L'API renvoie l'objet contenant { nom, tel, id }, on le stocke directement
        localStorage.setItem("user_session", JSON.stringify({
          nom: data.nom,
          tel: data.tel,
          id: data.id
        }));
        
        // Pas besoin de repasser par l'écran connexion, le compte est créé et la session est active !
        window.location.href = "/mes-annonces";
      } else {
        alert(data.error || "Une erreur est survenue");
      }
    } catch (error) {
      alert("Erreur réseau. Le serveur de Malicounda est injoignable.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="bg-white min-h-screen font-sans antialiased text-zinc-900">
      <Header />
      <main className="max-w-md mx-auto pt-32 px-6 pb-20">
        
        <div className="flex justify-center mb-8">
          <div className="w-20 h-20 bg-green-50 rounded-[30px] flex items-center justify-center border border-green-100 shadow-sm animate-bounce duration-[3s]">
            <BsStars size={32} className="text-green-600" />
          </div>
        </div>

        <div className="text-center mb-10">
          <h1 className="text-4xl font-black text-zinc-900 leading-none uppercase italic tracking-tighter">
            Rejoindre <span className="text-green-600">Diar na</span>
          </h1>
          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.3em] mt-3 leading-relaxed">
            Commencez à bâtir votre stock dès aujourd&apos;hui
          </p>
        </div>

        <form onSubmit={handleInscription} className="flex flex-col gap-5">
          {/* NOM COMPLET */}
          <div className="relative group">
            <BsPerson className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-300 group-focus-within:text-green-600 transition-colors" size={20} />
            <input
              type="text"
              name="nom"
              placeholder="Prénom et Nom"
              required
              disabled={loading}
              className="w-full pl-16 pr-6 py-6 bg-zinc-50 rounded-[28px] border-2 border-transparent focus:bg-white focus:border-green-100 shadow-sm focus:shadow-xl focus:shadow-green-50/50 text-lg font-bold transition-all outline-none disabled:opacity-50"
              value={form.nom}
              onChange={handleChange}
            />
          </div>

          {/* TÉLÉPHONE */}
          <div className="relative group">
            <BsPhone className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-300 group-focus-within:text-green-600 transition-colors" size={20} />
            <input
              type="tel"
              name="tel"
              placeholder="Numéro de téléphone"
              required
              disabled={loading}
              className="w-full pl-16 pr-6 py-6 bg-zinc-50 rounded-[28px] border-2 border-transparent focus:bg-white focus:border-green-100 shadow-sm focus:shadow-xl focus:shadow-green-50/50 text-lg font-bold transition-all outline-none disabled:opacity-50"
              value={form.tel}
              onChange={handleChange}
            />
          </div>

          {/* MOT DE PASSE */}
          <div className="relative group">
            <BsLock className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-300 group-focus-within:text-green-600 transition-colors" size={20} />
            <input
              type={showPass ? "text" : "password"}
              name="pass"
              placeholder="Créer un mot de passe"
              required
              disabled={loading}
              className="w-full pl-16 pr-16 py-6 bg-zinc-50 rounded-[28px] border-2 border-transparent focus:bg-white focus:border-green-100 shadow-sm focus:shadow-xl focus:shadow-green-50/50 text-lg font-bold transition-all outline-none disabled:opacity-50"
              value={form.pass}
              onChange={handleChange}
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              className="absolute right-6 top-1/2 -translate-y-1/2 text-zinc-300 hover:text-zinc-900 p-1 transition-all"
            >
              {showPass ? <BsEyeSlash size={24} /> : <BsEye size={24} />}
            </button>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className={`mt-4 w-full py-6 rounded-[28px] font-black text-xs uppercase tracking-[0.3em] shadow-2xl transition-all flex items-center justify-center gap-3 italic ${
              loading 
              ? "bg-zinc-100 text-zinc-300 cursor-not-allowed shadow-none" 
              : "bg-zinc-900 text-white active:scale-95 shadow-zinc-200 hover:bg-green-600"
            }`}
          >
            {loading ? (
              <div className="w-5 h-5 border-4 border-zinc-400 border-t-white rounded-full animate-spin" />
            ) : (
              <>Créer mon compte <BsArrowRight size={18} strokeWidth={3} /></>
            )}
          </button>
        </form>

        <div className="mt-12 text-center">
          <p className="text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
            Déjà parmi nous ?
          </p>
          <Link href="/connexion" className="inline-block mt-3 text-green-600 font-black text-sm uppercase italic tracking-tighter hover:underline">
            Se connecter à Diar na
          </Link>
        </div>

        <p className="text-center mt-20 text-[8px] font-bold text-zinc-300 uppercase tracking-[0.5em] px-10 leading-relaxed">
          Propulsé par NeoDigital — La résilience devient un empire
        </p>
      </main>
    </div>
  );
}
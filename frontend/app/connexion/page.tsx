"use client";
import { useState, FormEvent, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { BsPhone, BsLock, BsArrowRight, BsEye, BsEyeSlash, BsShieldLock } from "react-icons/bs";
import Header from "../../components/Header";
import Link from "next/link";

export default function Connexion() {
  const router = useRouter();
  const [form, setForm] = useState({ tel: "", pass: "" });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  // TYPAGE : FormEvent<HTMLFormElement> garantit la sécurité sur la soumission
  const handleConnexion = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          tel: form.tel, 
          password: form.pass 
        }),
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem("user_session", JSON.stringify(data));
        // Redirection forcée vers l'accueil
        window.location.href = "/";
      } else {
        alert(data.error || "Identifiants incorrects");
      }
    } catch (error) {
      alert("Connexion impossible. Vérifiez votre réseau.");
    } finally {
      setLoading(false);
    }
  };

  // TYPAGE : ChangeEvent pour les inputs pour une précision totale
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { type, value } = e.target;
    const key = type === "tel" ? "tel" : "pass";
    setForm(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="bg-white min-h-screen font-sans antialiased text-zinc-900">
      <Header />
      <main className="max-w-md mx-auto pt-32 px-6 pb-20">
        
        {/* LOGO TALISMAN */}
        <div className="flex justify-center mb-8 animate-in fade-in zoom-in duration-700">
            <div className="w-20 h-20 bg-zinc-50 rounded-[30px] flex items-center justify-center border border-zinc-100 shadow-inner">
                <BsShieldLock size={32} className="text-green-600" />
            </div>
        </div>

        <div className="bg-white p-2 md:p-4">
          <div className="text-center mb-10">
            <h1 className="text-4xl font-black text-zinc-900 leading-none uppercase italic tracking-tighter">
              Diar <span className="text-green-600">na</span>
            </h1>
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.3em] mt-3">
                Accédez à votre espace résilience
            </p>
          </div>

          <form onSubmit={handleConnexion} className="flex flex-col gap-5">
            {/* TÉLÉPHONE */}
            <div className="relative group">
              <BsPhone className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-300 group-focus-within:text-green-600 transition-colors" size={20} />
              <input
                type="tel"
                placeholder="Numéro de téléphone"
                required
                disabled={loading}
                className="w-full pl-16 pr-6 py-6 bg-zinc-50 rounded-[28px] border-2 border-transparent focus:bg-white focus:border-green-100 shadow-sm focus:shadow-xl focus:shadow-green-50/50 text-lg font-bold transition-all outline-none disabled:opacity-50"
                value={form.tel}
                onChange={(e) => setForm({...form, tel: e.target.value})}
              />
            </div>

            {/* MOT DE PASSE */}
            <div className="relative group">
              <BsLock className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-300 group-focus-within:text-green-600 transition-colors" size={20} />
              <input
                type={showPass ? "text" : "password"}
                placeholder="Mot de passe"
                required
                disabled={loading}
                className="w-full pl-16 pr-16 py-6 bg-zinc-50 rounded-[28px] border-2 border-transparent focus:bg-white focus:border-green-100 shadow-sm focus:shadow-xl focus:shadow-green-50/50 text-lg font-bold transition-all outline-none disabled:opacity-50"
                value={form.pass}
                onChange={(e) => setForm({...form, pass: e.target.value})}
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-6 top-1/2 -translate-y-1/2 text-zinc-300 hover:text-zinc-900 p-1 active:scale-75 transition-all"
              >
                {showPass ? <BsEyeSlash size={24} /> : <BsEye size={24} />}
              </button>
            </div>

            {/* BOUTON SE CONNECTER */}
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
                <>Ouvrir la session <BsArrowRight size={18} strokeWidth={3} /></>
              )}
            </button>
          </form>

          <div className="mt-12 text-center">
            <p className="text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
              Pas encore de compte ?
            </p>
            <Link href="/inscription" className="inline-block mt-3 text-green-600 font-black text-sm uppercase italic tracking-tighter hover:underline">
              Rejoindre l&apos;aventure Diar na
            </Link>
          </div>
        </div>

        {/* FOOTER DISCRET */}
        <p className="text-center mt-20 text-[8px] font-bold text-zinc-300 uppercase tracking-[0.5em]">
            Sécurisé par l&apos;anti-magie de Malicounda
        </p>
      </main>
    </div>
  );
}
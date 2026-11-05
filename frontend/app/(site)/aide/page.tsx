import type { Metadata } from "next";
import { SUPPORT_PHONE } from "@/lib/constants";

export const metadata: Metadata = { title: "Aide & sécurité" };

const tips = [
  ["Rencontrez-vous sur le campus", "Choisis un lieu fréquenté (bibliothèque, resto U, hall), en journée. Évite les chambres et les lieux isolés pour un premier échange."],
  ["Vérifie avant de payer", "Allume le téléphone, feuillette le livre, essaie le vêtement. Paie seulement quand tu as l'article en main."],
  ["Ne paie jamais à l'avance", "Pas d'acompte par Wave ou Orange Money à quelqu'un que tu n'as jamais vu. C'est l'arnaque la plus courante."],
  ["Garde tes échanges sur WhatsApp", "Ils te serviront de trace en cas de souci. Ne partage jamais tes codes ni ton mot de passe."],
  ["Un prix trop beau ?", "Méfie-toi des offres irréalistes et des vendeurs pressés. En cas de doute, demande l'avis d'un ami."],
];

export default function Aide() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold tracking-tight">Aide & sécurité</h1>
      <p className="mt-1 text-muted-foreground">Diar na met en relation des étudiants. Quelques réflexes pour que tout se passe bien.</p>
      <ol className="mt-6 space-y-3">
        {tips.map(([title, text], i) => (
          <li key={title} className="flex gap-4 rounded-2xl border border-border p-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">{i + 1}</span>
            <div><p className="font-semibold">{title}</p><p className="mt-0.5 text-sm text-muted-foreground">{text}</p></div>
          </li>
        ))}
      </ol>
      <section className="mt-8 space-y-4 text-[15px]">
        <h2 className="text-lg font-semibold">Questions fréquentes</h2>
        <div><p className="font-medium">Pourquoi dois-je me connecter pour contacter un vendeur ?</p><p className="text-muted-foreground">Pour protéger les numéros des étudiants contre les robots qui les collectent.</p></div>
        <div><p className="font-medium">Comment retirer mon annonce ?</p><p className="text-muted-foreground">Dans « Mes annonces », marque-la comme vendue ou supprime-la.</p></div>
        <div><p className="font-medium">Un problème avec une annonce ?</p><p className="text-muted-foreground">Écris à l&apos;équipe sur <a className="font-medium text-foreground underline underline-offset-2" href={`https://wa.me/${SUPPORT_PHONE}`} target="_blank" rel="noopener noreferrer">WhatsApp</a> avec le lien de l&apos;annonce.</p></div>
      </section>
    </div>
  );
}

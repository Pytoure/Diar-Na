import type { Metadata } from "next";

export const metadata: Metadata = { title: "Mentions & confidentialité" };

export default function Mentions() {
  return (
    <div className="mx-auto max-w-2xl space-y-6 text-[15px] leading-relaxed">
      <h1 className="text-2xl font-bold tracking-tight">Mentions & confidentialité</h1>
      <section><h2 className="font-semibold">Éditeur</h2><p className="text-muted-foreground">Diar na est édité par NeoDigital (Moïse Birame Touré), Sénégal. Diar na met en relation acheteurs et vendeurs et n&apos;intervient pas dans les transactions.</p></section>
      <section><h2 className="font-semibold">Données collectées</h2><p className="text-muted-foreground">Ton nom, ton numéro WhatsApp et un mot de passe chiffré (jamais stocké en clair). Ton numéro n&apos;est visible que des membres connectés qui consultent tes annonces. Les photos sont nettoyées de leurs métadonnées (dont la position GPS) avant d&apos;être publiées.</p></section>
      <section><h2 className="font-semibold">Cookies</h2><p className="text-muted-foreground">Un seul cookie, indispensable à ta connexion. Tes favoris restent sur ton appareil. Aucune publicité, aucun traceur.</p></section>
      <section><h2 className="font-semibold">Tes droits</h2><p className="text-muted-foreground">Tu peux supprimer tes annonces à tout moment et demander la suppression de ton compte en contactant l&apos;équipe.</p></section>
    </div>
  );
}

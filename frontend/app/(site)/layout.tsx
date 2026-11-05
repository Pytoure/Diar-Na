import Link from "next/link";
import { connection } from "next/server";
import { MailCheck } from "lucide-react";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import TabBar from "@/components/site/TabBar";
import { currentUser } from "@/lib/server/auth";

async function safeUser() {
  // L'en-tête dépend de la session : rendu à chaque requête (signal à Next.js, hors du try/catch).
  await connection();
  try {
    return await currentUser();
  } catch (err) {
    console.error("[session]", err);
    return null;
  }
}

export default async function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await safeUser();
  return (
    <>
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-background focus:px-4 focus:py-2 focus:shadow">
        Aller au contenu
      </a>
      <Header user={user} />
      {user && !user.verified && (
        <Link href="/verifier-email" className="block bg-amber-50 px-4 py-2.5 text-center text-sm text-amber-900 transition hover:bg-amber-100">
          <MailCheck className="mr-1.5 inline size-4 align-[-3px]" />
          Ajoute ton email @univ-thies.sn pour publier et contacter les vendeurs →
        </Link>
      )}
      <main id="contenu" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-28 md:pb-12">
        {children}
      </main>
      <Footer />
      <TabBar loggedIn={Boolean(user)} />
    </>
  );
}

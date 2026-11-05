import Link from "next/link";
import { SUPPORT_PHONE } from "@/lib/constants";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-border/70 pb-24 md:pb-0">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
        <p>© {new Date().getFullYear()} Diar na · Le marché des étudiants</p>
        <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Liens utiles">
          <Link href="/aide" className="hover:text-foreground">Aide & sécurité</Link>
          <Link href="/mentions" className="hover:text-foreground">Mentions & confidentialité</Link>
          <a href={`https://wa.me/${SUPPORT_PHONE}`} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">Contacter l&apos;équipe</a>
        </nav>
      </div>
    </footer>
  );
}

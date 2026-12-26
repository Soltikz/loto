import Link from "next/link";

export function Footer() {
  return (
    <footer className="site-footer mx-auto w-full max-w-5xl px-4 pb-28 text-xs text-slate-500 md:pb-8">
      <div className="flex flex-col gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <nav className="flex flex-wrap gap-x-4 gap-y-1 font-medium">
          <Link href="/mentions-legales" className="hover:text-slate-800">
            Mentions légales
          </Link>
          <Link href="/confidentialite" className="hover:text-slate-800">
            Confidentialité
          </Link>
          <Link href="/charte-des-avis" className="hover:text-slate-800">
            Charte des avis
          </Link>
        </nav>
        <p>
          Lotos : DATAtourisme, OpenAgenda et contributions des joueurs · Carte © OpenStreetMap · Adresses : API Adresse
        </p>
      </div>
    </footer>
  );
}

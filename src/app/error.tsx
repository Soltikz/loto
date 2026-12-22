"use client";

import Link from "next/link";

/** Erreur inattendue : message en français et possibilité de réessayer. */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="py-16 text-center">
      <p className="text-6xl font-black text-brand-600">Oups</p>
      <h1 className="mt-2 text-xl font-bold">Un problème est survenu</h1>
      <p className="mt-1 text-slate-600">Réessayez dans un instant. Si cela continue, revenez à l&apos;accueil.</p>
      <div className="mt-6 flex justify-center gap-2">
        <button type="button" onClick={reset} className="btn-primary">
          Réessayer
        </button>
        <Link href="/" className="btn-secondary">
          Accueil
        </Link>
      </div>
    </div>
  );
}

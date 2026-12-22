import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-16 text-center">
      <p className="text-6xl font-black text-brand-600">404</p>
      <h1 className="mt-2 text-xl font-bold">Ce numéro n&apos;est pas sorti…</h1>
      <p className="mt-1 text-slate-600">La page demandée n&apos;existe pas ou a été supprimée.</p>
      <Link href="/lotos" className="btn-primary mt-6">
        Voir les prochains lotos
      </Link>
    </div>
  );
}

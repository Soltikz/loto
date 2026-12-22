import Link from "next/link";
import { ChevronDown } from "lucide-react";

export const PAGE_SIZE = 30;

type SP = Record<string, string | string[] | undefined>;

/** Nombre de pages affichées (?page=2 → 60 résultats). */
export function parsePage(sp: SP): number {
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  return Math.max(1, Math.min(100, Number(raw) || 1));
}

/** Bouton « Voir plus » : recharge la même recherche avec une page de plus, sans remonter en haut. */
export function LoadMore({
  pathname,
  searchParams,
  page,
  shown,
  total,
  noun,
}: {
  pathname: string;
  searchParams: SP;
  page: number;
  shown: number;
  total: number;
  noun: string;
}) {
  if (shown >= total) return null;
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(searchParams)) {
    const val = Array.isArray(v) ? v[0] : v;
    if (val && k !== "page") p.set(k, val);
  }
  p.set("page", String(page + 1));
  const next = Math.min(PAGE_SIZE, total - shown);

  return (
    <div className="mt-6 flex flex-col items-center gap-1">
      <Link href={`${pathname}?${p}`} scroll={false} className="btn-secondary">
        <ChevronDown size={16} /> Voir {next} {noun} de plus
      </Link>
      <p className="text-xs text-slate-500">
        {shown} sur {total} affichés
      </p>
    </div>
  );
}

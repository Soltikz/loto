import Link from "next/link";
import Form from "next/form";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { Center, Filters } from "@/lib/queries";
import { NearMeControls } from "@/components/NearMe";

const RAYONS = [0, 5, 10, 20, 30, 50, 100];

/**
 * Filtres communs (agenda / organisateurs / carte).
 * Simple formulaire GET : fonctionne sans JavaScript et l'URL est partageable.
 */
export function FilterBar({
  action,
  filters,
  center,
  total,
  noun,
}: {
  action: string;
  filters: Filters;
  center?: Center | null;
  total?: number;
  noun?: [string, string];
}) {
  const active = !!(filters.q || filters.dept || filters.rayon || filters.noteMin);
  const geoFailed = filters.q && filters.rayon && !center;

  return (
    <Form action={action} className="card mb-4 p-3 sm:p-4">
      {filters.zoneSource === "url" && filters.lat != null && filters.lng != null && (
        <>
          <input type="hidden" name="lat" value={filters.lat} />
          <input type="hidden" name="lng" value={filters.lng} />
        </>
      )}
      <div className="flex gap-2">
        <label className="relative flex-1">
          <span className="sr-only">Ville ou code postal</span>
          <Search size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
          <input
            name="q"
            defaultValue={filters.q}
            placeholder="Ville ou code postal (ex : Hyères, 83400)"
            className="input pl-10"
            autoComplete="address-level2"
          />
        </label>
        <button type="submit" className="btn-primary shrink-0">
          <span className="hidden sm:inline">Rechercher</span>
          <Search size={18} className="sm:hidden" />
        </button>
      </div>

      <NearMeControls active={filters.zoneSource != null} label={center?.fromDevice ? center.place : null} rayon={filters.rayon} />

      <details className="group mt-2" open={active}>
        <summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-slate-600 select-none">
          <SlidersHorizontal size={15} /> Filtres et tri
          {active && <span className="rounded-full bg-brand-600 px-1.5 text-[11px] font-bold text-white">actifs</span>}
        </summary>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label>
            <span className="label">Rayon</span>
            <select name="rayon" defaultValue={String(filters.rayon)} className="input">
              {RAYONS.map((r) => (
                <option key={r} value={r}>
                  {r === 0 ? "Ville exacte" : `${r} km`}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Département</span>
            <input
              name="dept"
              defaultValue={filters.dept}
              placeholder="ex : 83"
              maxLength={3}
              inputMode="numeric"
              className="input"
            />
          </label>
          <label>
            <span className="label">Note minimale</span>
            <select name="noteMin" defaultValue={String(filters.noteMin)} className="input">
              <option value="0">Toutes</option>
              <option value="2.5">2,5 ★ et +</option>
              <option value="3">3 ★ et +</option>
              <option value="3.5">3,5 ★ et +</option>
              <option value="4">4 ★ et +</option>
              <option value="4.5">4,5 ★ et +</option>
            </select>
          </label>
          <label>
            <span className="label">Trier par</span>
            <select name="tri" defaultValue={filters.tri} className="input">
              <option value="date">Date la plus proche</option>
              <option value="note">Mieux notés</option>
              <option value="recent">Avis récents</option>
              <option value="distance">Distance (avec rayon)</option>
            </select>
          </label>
        </div>
        <div className="mt-3 flex justify-end gap-2">
          {active && (
            <Link href={action} className="btn-secondary py-2!">
              <X size={15} /> Réinitialiser
            </Link>
          )}
          <button type="submit" className="btn-primary py-2!">
            Appliquer
          </button>
        </div>
      </details>

      {(total != null || center || geoFailed) && (
        <p className="mt-2 text-xs text-slate-500">
          {total != null && noun && (
            <>
              <strong className="text-slate-700">{total}</strong> {total > 1 ? noun[1] : noun[0]}
            </>
          )}
          {center && (
            <>
              {" "}
              dans un rayon de {filters.rayon} km autour de <strong className="text-slate-700">{center.label}</strong>
            </>
          )}
          {geoFailed && <span className="text-amber-700"> — ville introuvable, recherche textuelle appliquée.</span>}
        </p>
      )}
    </Form>
  );
}

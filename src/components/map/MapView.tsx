"use client";

import dynamic from "next/dynamic";

/** Leaflet manipule `window` : chargement côté client uniquement. */
export const MapView = dynamic(() => import("./LotoMap"), {
  ssr: false,
  loading: () => (
    <div className="grid h-[60vh] animate-pulse place-items-center rounded-2xl border border-slate-200 bg-slate-100 text-sm text-slate-500">
      Chargement de la carte…
    </div>
  ),
});

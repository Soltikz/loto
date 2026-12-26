"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import L from "leaflet";
import { Circle, CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LocateFixed } from "lucide-react";
import { formatRating, isValidated, isWarning, reputation, REPUTATION_STYLES } from "@/lib/ratings";
import type { MapPoint } from "./types";

/**
 * Fonds de carte. Par défaut, les tuiles OpenStreetMap : gratuites mais réservées à un usage modéré
 * (https://operations.osmfoundation.org/policies/tiles/). En production, renseigner
 * NEXT_PUBLIC_MAP_TILES_URL (+ NEXT_PUBLIC_MAP_TILES_ATTRIBUTION) avec un fournisseur dédié.
 */
const TILES_URL = process.env.NEXT_PUBLIC_MAP_TILES_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILES_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_TILES_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">les contributeurs d’OpenStreetMap</a>';

const DEFAULT_CENTER: [number, number] = [46.6, 2.4]; // centre de la France

/** Marqueur coloré selon la réputation (divIcon : pas d'image à charger). */
function makeIcon(color: string, kind: MapPoint["kind"], count: number, label: string) {
  const radius = kind === "event" ? "50% 50% 50% 0" : "8px";
  const rotate = kind === "event" ? "rotate(-45deg)" : "none";
  const unrotate = kind === "event" ? "rotate(45deg)" : "none";
  const html = `
    <div style="position:relative;width:34px;height:34px;">
      <div style="width:34px;height:34px;background:${color};border-radius:${radius};transform:${rotate};
        border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);display:grid;place-items:center;">
        <span style="transform:${unrotate};color:#fff;font:700 11px/1 system-ui,sans-serif;">${label}</span>
      </div>
      ${
        count > 1
          ? `<span style="position:absolute;top:-6px;right:-8px;background:#15110f;color:#fff;border-radius:999px;
               font:700 10px/1 system-ui;padding:3px 5px;border:2px solid #fff;">${count}</span>`
          : ""
      }
    </div>`;
  return L.divIcon({
    html,
    className: "",
    iconSize: [34, 34],
    iconAnchor: kind === "event" ? [17, 34] : [17, 17],
    popupAnchor: [0, kind === "event" ? -32 : -16],
  });
}

/** Regroupe les points situés au même endroit (même salle). */
function groupByLocation(points: MapPoint[]) {
  const groups = new Map<string, MapPoint[]>();
  for (const p of points) {
    const key = `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  return [...groups.values()];
}

function FitBounds({
  points,
  center,
  radiusKm,
}: {
  points: MapPoint[];
  center?: [number, number] | null;
  radiusKm?: number | null;
}) {
  const map = useMap();
  const key = points.map((p) => p.id).join("|") + String(center) + String(radiusKm);
  useEffect(() => {
    // Zone de recherche connue : on cadre sur le cercle.
    if (center && radiusKm) {
      map.fitBounds(L.latLng(center).toBounds(radiusKm * 2000), { padding: [20, 20] });
      return;
    }
    if (points.length === 0) {
      if (center) map.setView(center, 11);
      return;
    }
    const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number]));
    if (center) bounds.extend(center);
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map]);
  return null;
}

/** Bouton « Autour de moi » : filtre la carte autour de la position du navigateur. */
function LocateControl({ active }: { active: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const locate = () => {
    if (!navigator.geolocation) return setError("Localisation indisponible");
    setLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        try {
          localStorage.setItem("lotoavis:geo", "auto");
        } catch {}
        // Même mécanisme que le reste du site : position arrondie (~1 km) mémorisée sur l'appareil.
        document.cookie = `lotoavis_zone=${p.coords.latitude.toFixed(2)}_${p.coords.longitude.toFixed(2)}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
        const q = new URLSearchParams(searchParams.toString());
        for (const k of ["lat", "lng", "q", "dept", "page"]) q.delete(k);
        router.replace(q.size ? `${pathname}?${q}` : pathname, { scroll: false });
        router.refresh();
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        setError(err.code === err.PERMISSION_DENIED ? "Localisation refusée" : "Position introuvable");
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 10 * 60_000 },
    );
  };

  return (
    <div className="absolute right-3 bottom-6 z-[1000] flex flex-col items-end gap-1">
      {error && <span className="rounded-full bg-white px-2 py-1 text-xs font-semibold text-amber-700 shadow">{error}</span>}
      <button
        type="button"
        onClick={locate}
        className="flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-lg ring-1 ring-slate-200 active:scale-95"
      >
        <LocateFixed size={16} className={loading ? "animate-spin" : ""} /> {active ? "Me relocaliser" : "Autour de moi"}
      </button>
    </div>
  );
}

export default function LotoMap({
  points,
  center,
  className = "h-[60vh]",
  locate = true,
  zoom = 6,
  radiusKm,
  userPosition,
}: {
  points: MapPoint[];
  center?: [number, number] | null;
  className?: string;
  locate?: boolean;
  zoom?: number;
  /** Rayon de recherche à dessiner autour du centre (km). */
  radiusKm?: number | null;
  /** Position (arrondie) de l'utilisateur, affichée en point bleu. */
  userPosition?: [number, number] | null;
}) {
  const groups = useMemo(() => groupByLocation(points), [points]);

  return (
    <div className={`map-frame relative overflow-hidden rounded-2xl border border-slate-200 shadow-sm ${className}`}>
      <MapContainer
        center={center ?? (points[0] ? [points[0].lat, points[0].lng] : DEFAULT_CENTER)}
        zoom={zoom}
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer attribution={TILES_ATTRIBUTION} url={TILES_URL} />
        <FitBounds points={points} center={center} radiusKm={radiusKm} />
        {locate && <LocateControl active={!!userPosition} />}
        {center && radiusKm ? (
          <Circle
            center={center}
            radius={radiusKm * 1000}
            pathOptions={{ color: "#a81826", weight: 2, fillColor: "#c8202f", fillOpacity: 0.06, dashArray: "6 6" }}
          />
        ) : null}
        {userPosition && (
          <CircleMarker
            center={userPosition}
            radius={8}
            pathOptions={{ color: "#fff", weight: 3, fillColor: "#2563eb", fillOpacity: 1 }}
          />
        )}

        {groups.map((group) => {
          const p = group[0];
          const rep = reputation(p.ratingAvg, p.reviewCount);
          const color = REPUTATION_STYLES[rep].hex;
          const label = p.reviewCount ? formatRating(p.ratingAvg) : "?";
          return (
            <Marker key={p.id} position={[p.lat, p.lng]} icon={makeIcon(color, p.kind, group.length, label)}>
              <Popup minWidth={220} maxWidth={280}>
                <div className="space-y-2 text-slate-800">
                  {group.slice(0, 5).map((g) => (
                    <PopupItem key={g.id} point={g} />
                  ))}
                  {group.length > 5 && (
                    <p className="text-xs text-slate-500">+ {group.length - 5} autre(s) au même endroit</p>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}

function PopupItem({ point: p }: { point: MapPoint }) {
  const rep = reputation(p.ratingAvg, p.reviewCount);
  return (
    <div className="border-b border-slate-100 pb-2 last:border-0 last:pb-0">
      <p className="text-[11px] font-semibold tracking-wide text-brand-700 uppercase">{p.subtitle}</p>
      <p className="text-sm leading-snug font-bold">{p.title}</p>
      {p.place && <p className="text-xs text-slate-500">{p.place}</p>}
      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
        <span
          className="rounded-full px-1.5 py-0.5 font-bold text-white"
          style={{ background: REPUTATION_STYLES[rep].hex }}
        >
          ★ {p.reviewCount ? `${formatRating(p.ratingAvg)} (${p.reviewCount})` : "Pas d'avis"}
        </span>
        {p.kind === "event" && <span className="truncate text-slate-600">{p.organizerName}</span>}
        {isValidated(p.ratingAvg, p.reviewCount) && <span className="font-semibold text-emerald-700">✔ Validé</span>}
        {isWarning(p.ratingAvg, p.reviewCount) && <span className="font-semibold text-red-700">⚠ Prudence</span>}
      </p>
      <Link href={p.href} className="mt-1 inline-block text-xs font-semibold text-brand-700! hover:underline">
        Voir la fiche →
      </Link>
    </div>
  );
}

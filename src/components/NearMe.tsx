"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Globe, Loader2, LocateFixed, MapPin } from "lucide-react";

/**
 * Localisation de l'utilisateur pour limiter le site à sa zone.
 *
 * - <GeoOnArrival /> (dans le layout) demande la position dès l'arrivée sur le site.
 * - La position, arrondie à ~1 km, est gardée sur l'appareil dans le cookie
 *   `lotoavis_zone` : le serveur l'utilise pour filtrer toutes les pages.
 *   Elle n'est jamais enregistrée en base.
 * - Refus ou « Toute la France » → cookie "all" : on ne redemande plus.
 */

const COOKIE = "lotoavis_zone";
const PREF_KEY = "lotoavis:geo"; // "auto" | "refused"
const SESSION_KEY = "lotoavis:geo-refreshed";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 jours

/* ------------------------------------------------------------------ */
/* Stockage                                                            */
/* ------------------------------------------------------------------ */

function readZone(): string | null {
  const m = document.cookie.match(/(?:^|;\s*)lotoavis_zone=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

function writeZone(value: string) {
  document.cookie = `${COOKIE}=${value}; path=/; max-age=${MAX_AGE}; samesite=lax`;
}

function storage(kind: "local" | "session") {
  try {
    return kind === "local" ? localStorage : sessionStorage;
  } catch {
    return null; // navigation privée stricte
  }
}

const getPref = () => storage("local")?.getItem(PREF_KEY) ?? null;
const setPref = (v: "auto" | "refused" | null) => {
  const s = storage("local");
  if (!s) return;
  if (v) s.setItem(PREF_KEY, v);
  else s.removeItem(PREF_KEY);
};

/** Position arrondie à 2 décimales (~1 km), au format du cookie. */
function zoneValue(pos: GeolocationPosition) {
  return `${pos.coords.latitude.toFixed(2)}_${pos.coords.longitude.toFixed(2)}`;
}

function requestPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("unavailable"));
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: 15_000,
      maximumAge: 10 * 60_000,
    });
  });
}

const isDenied = (e: unknown) => (e as GeolocationPositionError)?.code === 1;

/* ------------------------------------------------------------------ */
/* Demande à l'arrivée sur le site                                     */
/* ------------------------------------------------------------------ */

type Toast = { kind: "info" | "ok" | "warn"; text: string } | null;

export function GeoOnArrival() {
  const router = useRouter();
  const [toast, setToast] = useState<Toast>(null);

  useEffect(() => {
    if (!("geolocation" in navigator)) return;
    const zone = readZone();
    if (zone === "all" || getPref() === "refused") return;

    let cancelled = false;
    const apply = (pos: GeolocationPosition, announce: boolean) => {
      if (cancelled) return;
      const value = zoneValue(pos);
      setPref("auto");
      if (value !== readZone()) {
        writeZone(value);
        router.refresh(); // le serveur relit le cookie et filtre la page
      }
      if (announce) {
        setToast({ kind: "ok", text: "Lotos affichés autour de vous (30 km)" });
        setTimeout(() => setToast(null), 4000);
      } else setToast(null);
    };

    if (zone) {
      // Position déjà connue : mise à jour silencieuse une fois par session (sans redemander).
      if (storage("session")?.getItem(SESSION_KEY)) return;
      storage("session")?.setItem(SESSION_KEY, "1");
      navigator.permissions
        ?.query({ name: "geolocation" })
        .then((p) => {
          if (p.state === "granted") requestPosition().then((pos) => apply(pos, false), () => {});
        })
        .catch(() => {});
      return;
    }

    // Première visite : on demande la position tout de suite.
    setToast({ kind: "info", text: "Recherche des lotos près de chez vous…" });
    requestPosition().then(
      (pos) => apply(pos, true),
      (err) => {
        if (cancelled) return;
        if (isDenied(err)) {
          setPref("refused");
          writeZone("all");
          setToast({ kind: "warn", text: "Localisation refusée : tous les lotos de France sont affichés." });
          setTimeout(() => setToast(null), 6000);
        } else setToast(null);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (!toast) return null;
  const styles = {
    info: "bg-slate-900 text-white",
    ok: "bg-brand-600 text-white",
    warn: "bg-amber-100 text-amber-900 ring-1 ring-amber-300",
  };
  return (
    <div className="geo-toast pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 md:bottom-6">
      <div
        role="status"
        className={`entree-ressort pointer-events-auto flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold shadow-xl ${styles[toast.kind]}`}
      >
        {toast.kind === "info" ? <Loader2 size={16} className="animate-spin" /> : <MapPin size={16} />}
        {toast.text}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pastille + boutons dans la barre de filtres / l'accueil              */
/* ------------------------------------------------------------------ */

export function NearMeControls({
  active,
  label,
  rayon,
}: {
  /** Une zone est appliquée (position de l'appareil ou lien partagé). */
  active: boolean;
  label?: string | null;
  rayon: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [busy, startTransition] = useTransition();
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const go = useCallback(
    (drop: string[]) => {
      const p = new URLSearchParams(searchParams.toString());
      for (const k of drop) p.delete(k);
      const url = p.size ? `${pathname}?${p}` : pathname;
      startTransition(() => {
        router.replace(url, { scroll: false });
        router.refresh();
      });
    },
    [pathname, router, searchParams],
  );

  const locate = async () => {
    setError(null);
    setLocating(true);
    try {
      const pos = await requestPosition();
      setPref("auto");
      writeZone(zoneValue(pos));
      // La zone remplace une ville / un département saisis.
      go(["lat", "lng", "q", "dept", "page"]);
    } catch (e) {
      setError(isDenied(e) ? "Localisation bloquée par le navigateur (réglages du site)." : "Position introuvable.");
    } finally {
      setLocating(false);
    }
  };

  const allFrance = () => {
    setPref("refused");
    writeZone("all");
    go(["lat", "lng", "rayon", "page"]);
  };

  const spinning = busy || locating;

  if (active) {
    return (
      <div className="near-me mt-2 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-800 ring-1 ring-brand-200">
          <LocateFixed size={14} /> Autour de {label ?? "vous"} · {rayon} km
        </span>
        <button
          type="button"
          onClick={allFrance}
          disabled={spinning}
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
        >
          {spinning ? <Loader2 size={12} className="animate-spin" /> : <Globe size={12} />} Toute la France
        </button>
      </div>
    );
  }

  return (
    <div className="near-me mt-2 flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={locate}
        disabled={spinning}
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50 disabled:opacity-70"
      >
        {spinning ? <Loader2 size={14} className="animate-spin" /> : <LocateFixed size={14} />} Autour de moi
      </button>
      {error && <span className="text-xs text-amber-700">{error}</span>}
    </div>
  );
}

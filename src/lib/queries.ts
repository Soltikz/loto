import "server-only";
import { prisma } from "@/lib/prisma";
import { geocodeArea, reverseGeocode } from "@/lib/geocode";
import { distanceKm, normalize } from "@/lib/geo";

export type SortKey = "date" | "note" | "recent" | "distance";

export type Filters = {
  q: string; // ville ou code postal
  dept: string; // département (ex : 83)
  rayon: number; // km, 0 = pas de rayon
  noteMin: number; // 0 = pas de minimum
  tri: SortKey;
  /** Position de l'utilisateur (géolocalisation du navigateur, arrondie à ~1 km). */
  lat: number | null;
  lng: number | null;
  /** D'où vient la position : lien partagé ("url") ou appareil de l'utilisateur ("device"). */
  zoneSource: "url" | "device" | null;
};

type SP = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Rayon appliqué par défaut quand on filtre autour de la position de l'utilisateur. */
export const DEFAULT_NEAR_ME_KM = 30;

function coord(v: string, min: number, max: number): number | null {
  const n = Number(v);
  return v !== "" && Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : null;
}

/**
 * Priorité de la zone de recherche :
 *   1. ville / code postal saisi (q)  2. département choisi
 *   3. position dans l'URL (lien partagé)  4. position mémorisée sur l'appareil (cookie)
 */
export function parseFilters(
  sp: SP,
  defaultSort: SortKey = "date",
  device: { lat: number; lng: number } | "all" | null = null,
): Filters {
  const tri = first(sp.tri) as SortKey;
  const q = first(sp.q).trim();
  const dept = first(sp.dept).trim().toUpperCase();

  let lat: number | null = null;
  let lng: number | null = null;
  let zoneSource: Filters["zoneSource"] = null;
  if (!q && !dept) {
    lat = coord(first(sp.lat), -90, 90);
    lng = coord(first(sp.lng), -180, 180);
    if (lat != null && lng != null) zoneSource = "url";
    else if (device && device !== "all") {
      ({ lat, lng } = device);
      zoneSource = "device";
    } else lat = lng = null;
  }

  const rayon = Math.max(0, Math.min(200, Number(first(sp.rayon)) || 0));
  return {
    q,
    dept,
    rayon: zoneSource && !rayon ? DEFAULT_NEAR_ME_KM : rayon,
    noteMin: Math.max(0, Math.min(5, Number(first(sp.noteMin)) || 0)),
    tri: ["date", "note", "recent", "distance"].includes(tri) ? tri : defaultSort,
    lat,
    lng,
    zoneSource,
  };
}

export type Center = { lat: number; lng: number; label: string; fromDevice?: boolean; place?: string };

/** Centre de recherche : position du navigateur, sinon ville / code postal géocodé (si rayon). */
/**
 * Mode « Ville exacte » avec un code postal : nom de la commune correspondante,
 * pour retrouver aussi les lotos enregistrés sous un autre code postal de la même commune
 * (Martigues 13500 / 13117, arrondissements de Marseille…).
 */
async function communeOf(f: Filters): Promise<string | null> {
  if (!/^\d{5}$/.test(f.q)) return null;
  const r = await geocodeArea(f.q);
  // « Marseille 8e Arrondissement » → « Marseille » (les lotos importés portent souvent le nom court).
  return r?.city ? r.city.replace(/\s+\d+(er|e)\s+arrondissement$/i, "") : null;
}

function sameCommune(commune: string | null, city: string): boolean {
  if (!commune) return false;
  const a = normalize(commune);
  const b = normalize(city);
  return a === b || b.startsWith(a + " ");
}

async function resolveCenter(f: Filters): Promise<Center | null> {
  if (f.lat != null && f.lng != null) {
    const place = await reverseGeocode(f.lat, f.lng);
    return {
      lat: f.lat,
      lng: f.lng,
      label: place ? `vous (${place.city})` : "votre position",
      place: place?.city,
      fromDevice: true,
    };
  }
  if (!f.q || !f.rayon) return null;
  const r = await geocodeArea(f.q);
  return r ? { lat: r.lat, lng: r.lng, label: `${r.city} (${r.postalCode})` } : null;
}

function textMatch(q: string, fields: (string | null | undefined)[]): boolean {
  if (!q) return true;
  if (/^\d{2,5}$/.test(q)) return fields.some((f) => f && /^\d{5}$/.test(f) && f.startsWith(q));
  const nq = normalize(q);
  return fields.some((f) => f && normalize(f).includes(nq));
}

type WithRating = { ratingAvg: number | null; reviewCount: number; lastReviewAt: Date | null } | null;

/** Organisateurs sans avis (ou inconnus) en dernier. */
function byRating(a: WithRating, b: WithRating) {
  const ra = a?.reviewCount ? (a.ratingAvg ?? -1) : -1;
  const rb = b?.reviewCount ? (b.ratingAvg ?? -1) : -1;
  return rb - ra || (b?.reviewCount ?? 0) - (a?.reviewCount ?? 0);
}

function byRecentReview(a: WithRating, b: WithRating) {
  return (b?.lastReviewAt?.getTime() ?? 0) - (a?.lastReviewAt?.getTime() ?? 0);
}

const organizerSummary = {
  select: { id: true, slug: true, name: true, ratingAvg: true, reviewCount: true, lastReviewAt: true },
} as const;

/* ------------------------------------------------------------------ */
/* Événements                                                          */
/* ------------------------------------------------------------------ */

export async function getUpcomingEvents(f: Filters, limit?: number, { past = false }: { past?: boolean } = {}) {
  const center = await resolveCenter(f);
  // On garde les lotos commencés depuis moins de 4 h (en cours).
  const since = new Date(Date.now() - 4 * 3600_000);

  // Lotos passés (à noter) : les 60 derniers jours, du plus récent au plus ancien.
  const startsAt = past ? { gte: new Date(Date.now() - PAST_DAYS * 86_400_000), lt: new Date() } : { gte: since };

  const events = await prisma.event.findMany({
    where: { hidden: false, startsAt, ...(f.dept ? { department: f.dept } : {}) },
    include: { organizer: organizerSummary },
    orderBy: { startsAt: past ? "desc" : "asc" },
  });

  let rows = events.map((e) => ({
    ...e,
    distance: center && e.lat != null && e.lng != null ? distanceKm(center, { lat: e.lat, lng: e.lng }) : null,
  }));

  if (center) rows = rows.filter((e) => e.distance != null && e.distance <= f.rayon);
  else if (f.q) {
    const commune = await communeOf(f);
    rows = rows.filter((e) => sameCommune(commune, e.city) || textMatch(f.q, [e.city, e.postalCode, e.venue, e.organizer?.name]));
  }

  if (f.noteMin)
    rows = rows.filter((e) => !!e.organizer && e.organizer.reviewCount > 0 && (e.organizer.ratingAvg ?? 0) >= f.noteMin);

  if (f.tri === "note") rows.sort((a, b) => byRating(a.organizer, b.organizer) || +a.startsAt - +b.startsAt);
  else if (f.tri === "recent") rows.sort((a, b) => byRecentReview(a.organizer, b.organizer) || +a.startsAt - +b.startsAt);
  else if (f.tri === "distance" && center) rows.sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));

  return { events: limit ? rows.slice(0, limit) : rows, center, total: rows.length };
}

export const PAST_DAYS = 60;

export type UpcomingEvent = Awaited<ReturnType<typeof getUpcomingEvents>>["events"][number];

/* ------------------------------------------------------------------ */
/* Organisateurs                                                       */
/* ------------------------------------------------------------------ */

export async function getOrganizers(f: Filters) {
  const center = await resolveCenter(f);
  const now = new Date();

  const organizers = await prisma.organizer.findMany({
    where: f.dept ? { department: f.dept } : {},
    include: {
      events: { where: { hidden: false, startsAt: { gte: now } }, orderBy: { startsAt: "asc" }, take: 1 },
      _count: { select: { events: { where: { hidden: false, startsAt: { gte: now } } } } },
    },
    orderBy: { name: "asc" },
  });

  let rows = organizers.map((o) => ({
    ...o,
    nextEvent: o.events[0] ?? null,
    upcomingCount: o._count.events,
    distance: center && o.lat != null && o.lng != null ? distanceKm(center, { lat: o.lat, lng: o.lng }) : null,
  }));

  if (center) rows = rows.filter((o) => o.distance != null && o.distance <= f.rayon);
  else if (f.q) {
    const commune = await communeOf(f);
    rows = rows.filter((o) => sameCommune(commune, o.city) || textMatch(f.q, [o.city, o.postalCode, o.name, o.usualVenue]));
  }

  if (f.noteMin) rows = rows.filter((o) => o.reviewCount > 0 && (o.ratingAvg ?? 0) >= f.noteMin);

  if (f.tri === "note") rows.sort(byRating);
  else if (f.tri === "recent") rows.sort(byRecentReview);
  else if (f.tri === "distance" && center) rows.sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
  else if (f.tri === "date")
    rows.sort(
      (a, b) =>
        (a.nextEvent?.startsAt.getTime() ?? Infinity) - (b.nextEvent?.startsAt.getTime() ?? Infinity) ||
        a.name.localeCompare(b.name, "fr"),
    );

  return { organizers: rows, center, total: rows.length };
}

export type OrganizerRow = Awaited<ReturnType<typeof getOrganizers>>["organizers"][number];

/* ------------------------------------------------------------------ */
/* Avis                                                                */
/* ------------------------------------------------------------------ */

export async function getRecentReviews(limit = 6) {
  return prisma.review.findMany({
    where: { hidden: false },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      user: { select: { name: true } },
      organizer: { select: { slug: true, name: true, city: true } },
    },
  });
}

export type ReviewWithRelations = Awaited<ReturnType<typeof getRecentReviews>>[number];

/** Recalcule la note moyenne / nombre d'avis mis en cache sur l'organisateur. */
export async function recomputeOrganizerStats(organizerId: string) {
  const agg = await prisma.review.aggregate({
    where: { organizerId, hidden: false }, // les avis masqués par la modération ne comptent pas
    _avg: { overall: true },
    _count: true,
    _max: { createdAt: true },
  });
  await prisma.organizer.update({
    where: { id: organizerId },
    data: {
      ratingAvg: agg._avg.overall == null ? null : Math.round(agg._avg.overall * 10) / 10,
      reviewCount: agg._count,
      lastReviewAt: agg._max.createdAt,
    },
  });
}

/** Liste légère pour les sélecteurs des formulaires. */
export async function getOrganizerOptions(where: { department?: string } = {}) {
  return prisma.organizer.findMany({
    where,
    select: { id: true, name: true, city: true, postalCode: true, usualVenue: true, address: true },
    orderBy: { name: "asc" },
  });
}

export type OrganizerOption = Awaited<ReturnType<typeof getOrganizerOptions>>[number];

/**
 * Import OpenAgenda (API v2, clé publique en lecture).
 * Doc : https://developers.openagenda.com/en/evenements/lecture
 *
 * OpenAgenda n'a pas de recherche globale d'événements : on découvre d'abord les
 * agendas pertinents (recherche « loto », « quine » + noms des départements),
 * puis on lit leurs événements à venir filtrés par texte et par zone géographique.
 * Pour figer la liste : OPENAGENDA_AGENDAS="uid1,uid2,…".
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parisToDate } from "../time";
import {
  cleanText,
  extractCardPrice,
  extractTimes,
  inDepartments,
  isLoto,
  wantedDepartments,
  type ImportedEvent,
} from "./common";

const API = "https://api.openagenda.com/v2";

const PACA = new Set(["04", "05", "06", "13", "83", "84"]);

const DEPT_NAMES: Record<string, string> = {
  "01": "Ain", "02": "Aisne", "03": "Allier", "04": "Alpes-de-Haute-Provence", "05": "Hautes-Alpes",
  "06": "Alpes-Maritimes", "07": "Ardèche", "08": "Ardennes", "09": "Ariège", "10": "Aube", "11": "Aude",
  "12": "Aveyron", "13": "Bouches-du-Rhône", "14": "Calvados", "15": "Cantal", "16": "Charente",
  "17": "Charente-Maritime", "18": "Cher", "19": "Corrèze", "2A": "Corse-du-Sud", "2B": "Haute-Corse",
  "21": "Côte-d'Or", "22": "Côtes-d'Armor", "23": "Creuse", "24": "Dordogne", "25": "Doubs", "26": "Drôme",
  "27": "Eure", "28": "Eure-et-Loir", "29": "Finistère", "30": "Gard", "31": "Haute-Garonne", "32": "Gers",
  "33": "Gironde", "34": "Hérault", "35": "Ille-et-Vilaine", "36": "Indre", "37": "Indre-et-Loire", "38": "Isère",
  "39": "Jura", "40": "Landes", "41": "Loir-et-Cher", "42": "Loire", "43": "Haute-Loire", "44": "Loire-Atlantique",
  "45": "Loiret", "46": "Lot", "47": "Lot-et-Garonne", "48": "Lozère", "49": "Maine-et-Loire", "50": "Manche",
  "51": "Marne", "52": "Haute-Marne", "53": "Mayenne", "54": "Meurthe-et-Moselle", "55": "Meuse", "56": "Morbihan",
  "57": "Moselle", "58": "Nièvre", "59": "Nord", "60": "Oise", "61": "Orne", "62": "Pas-de-Calais",
  "63": "Puy-de-Dôme", "64": "Pyrénées-Atlantiques", "65": "Hautes-Pyrénées", "66": "Pyrénées-Orientales",
  "67": "Bas-Rhin", "68": "Haut-Rhin", "69": "Rhône", "70": "Haute-Saône", "71": "Saône-et-Loire", "72": "Sarthe",
  "73": "Savoie", "74": "Haute-Savoie", "75": "Paris", "76": "Seine-Maritime", "77": "Seine-et-Marne",
  "78": "Yvelines", "79": "Deux-Sèvres", "80": "Somme", "81": "Tarn", "82": "Tarn-et-Garonne", "83": "Var",
  "84": "Vaucluse", "85": "Vendée", "86": "Vienne", "87": "Haute-Vienne", "88": "Vosges", "89": "Yonne",
  "90": "Territoire de Belfort", "91": "Essonne", "92": "Hauts-de-Seine", "93": "Seine-Saint-Denis",
  "94": "Val-de-Marne", "95": "Val-d'Oise", "971": "Guadeloupe", "972": "Martinique", "973": "Guyane",
  "974": "La Réunion", "976": "Mayotte",
};

/** Boîte englobante de la région PACA (utilisée seulement si on n'importe que des départements PACA). */
const PACA_BOX = { north: 45.15, east: 7.75, south: 42.95, west: 4.2 };

type OAEvent = {
  uid: number;
  slug?: string;
  title?: string;
  description?: string;
  longDescription?: string;
  conditions?: string;
  keywords?: string[];
  timings?: { begin: string; end: string }[];
  status?: number;
  canonicalUrl?: string;
  originAgenda?: { uid: number; title?: string; slug?: string };
  registration?: { type: string; value: string }[];
  location?: {
    name?: string;
    address?: string;
    city?: string;
    postalCode?: string;
    latitude?: number;
    longitude?: number;
    adminLevel2?: string;
  };
  rights?: { license?: string; licensor?: string; publisher?: string } | null;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function api<T>(path: string, params: URLSearchParams, key: string): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${API}${path}?${params}`, { headers: { key }, signal: AbortSignal.timeout(20_000) });
    if (res.status === 429 && attempt < 3) {
      await sleep(2000 * (attempt + 1));
      continue;
    }
    if (!res.ok) throw new Error(`OpenAgenda ${path} → HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
    return (await res.json()) as T;
  }
}

/** Recherche des agendas susceptibles de contenir des lotos de la zone. */
export async function discoverAgendas(key: string, log = console.log): Promise<{ uid: number; title: string }[]> {
  const pinned = (process.env.OPENAGENDA_AGENDAS ?? "").split(/[,\s]+/).filter(Boolean);
  if (pinned.length) return pinned.map((uid) => ({ uid: Number(uid), title: `agenda ${uid}` }));

  const depts = wantedDepartments();
  const national = !depts;
  const names = (depts ? [...depts] : Object.keys(DEPT_NAMES)).map((d) => DEPT_NAMES[d]).filter(Boolean);
  // Ordre = priorité de lecture : les recherches les plus ciblées d'abord.
  // En national, on ne cherche pas les noms de départements seuls (des milliers d'agendas de communes).
  const queries = national
    ? ["loto", "quine", "super loto", ...names.map((n) => `loto ${n}`)]
    : [...names.map((n) => `loto ${n}`), ...names.map((n) => `quine ${n}`), "loto", "quine", "super loto", ...names];

  const found = new Map<number, string>();
  const max = Number(process.env.OPENAGENDA_MAX_AGENDAS ?? (national ? 3000 : 1500));
  for (const q of queries) {
    let after: (string | number)[] | null = null;
    do {
      const p = new URLSearchParams({ search: q, size: "100" });
      if (after) for (const a of after) p.append("after[]", String(a));
      const r: { agendas: { uid: number; title: string }[]; after?: (string | number)[] | null } = await api(
        "/agendas",
        p,
        key,
      );
      for (const a of r.agendas) found.set(a.uid, a.title);
      after = r.agendas.length === 100 ? (r.after ?? null) : null;
      await sleep(150);
    } while (after && found.size < max);
  }
  log(`  OpenAgenda : ${found.size} agendas candidats`);
  return [...found].slice(0, max).map(([uid, title]) => ({ uid, title }));
}

async function fetchAgendaEvents(key: string, agendaUid: number): Promise<OAEvent[]> {
  const out: OAEvent[] = [];
  const depts = wantedDepartments();
  const onlyPaca = depts && [...depts].every((d) => PACA.has(d));

  for (const search of ["loto", "quine"]) {
    let after: string[] | null = null;
    do {
      const p = new URLSearchParams({ search, detailed: "1", monolingual: "fr", size: "300" });
      p.append("relative[]", "current");
      p.append("relative[]", "upcoming");
      if (onlyPaca) {
        p.set("geo[northEast][lat]", String(PACA_BOX.north));
        p.set("geo[northEast][lng]", String(PACA_BOX.east));
        p.set("geo[southWest][lat]", String(PACA_BOX.south));
        p.set("geo[southWest][lng]", String(PACA_BOX.west));
      }
      if (after) for (const a of after) p.append("after[]", a);
      const r: { events: OAEvent[]; after: string[] | null } = await api(`/agendas/${agendaUid}/events`, p, key);
      out.push(...r.events);
      after = r.after && r.events.length ? r.after : null;
      await sleep(150);
    } while (after);
  }
  return out;
}

function credit(e: OAEvent): string {
  const r = e.rights ?? {};
  const who = r.publisher || r.licensor || e.originAgenda?.title;
  return ["OpenAgenda", who, r.license].filter(Boolean).join(" · ");
}

function contactOf(e: OAEvent): string | null {
  const reg = (e.registration ?? []).filter((r) => r.type === "phone" || r.type === "email").map((r) => r.value);
  return reg.length ? reg.slice(0, 2).join(" · ") : null;
}

/** Transforme un événement OpenAgenda en lotos (un par créneau horaire à venir). */
export function mapOpenAgendaEvent(e: OAEvent): ImportedEvent[] {
  const title = (e.title ?? "").trim();
  const text = [e.description, e.longDescription, e.conditions].filter(Boolean).join("\n");
  if (!title || !isLoto(title, `${text} ${(e.keywords ?? []).join(" ")}`)) return [];

  const loc = e.location ?? {};
  const postalCode = (loc.postalCode ?? "").trim();
  const city = (loc.city ?? "").trim();
  if (!/^\d{5}$/.test(postalCode) || !city) return [];
  if (!inDepartments(postalCode, wantedDepartments())) return [];

  const { doors } = extractTimes(text);
  const now = Date.now();
  const timings = (e.timings ?? []).filter((t) => new Date(t.end).getTime() > now).slice(0, 12);

  return timings.map((t) => {
    // OpenAgenda fournit l'heure avec son fuseau : on la reprend telle quelle.
    const startsAt = new Date(t.begin);
    // Un créneau « journée entière » (00:00) signifie que l'heure n'est pas connue.
    const hhmm = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" }).format(startsAt);
    const allDay = hhmm === "00:00";
    const dateStr = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(startsAt);
    const fallback = extractTimes(text).start;
    return {
      source: "openagenda" as const,
      externalId: `${e.uid}@${t.begin}`,
      title,
      startsAt: allDay ? parisToDate(dateStr, fallback ?? "14:00") : startsAt,
      timeConfirmed: !allDay || !!fallback,
      doorsOpen: doors,
      venue: (loc.name ?? "").trim() || city,
      address: loc.address ? loc.address.replace(new RegExp(`,?\\s*${postalCode}.*$`), "").trim() || null : null,
      city,
      postalCode,
      lat: typeof loc.latitude === "number" ? loc.latitude : null,
      lng: typeof loc.longitude === "number" ? loc.longitude : null,
      cardPrice: extractCardPrice(text),
      info: cleanText(e.longDescription || e.description),
      contact: contactOf(e),
      sourceUrl: e.canonicalUrl ?? (e.originAgenda?.slug && e.slug ? `https://openagenda.com/${e.originAgenda.slug}/events/${e.slug}` : null),
      sourceCredit: credit(e),
      organizerName: null,
      cancelled: e.status === 6 || e.status === 4 || e.status === 3,
    };
  });
}

/* ------------------------------------------------------------------ */
/* Mémoire des agendas utiles (.cache/openagenda-agendas.json)          */
/* ------------------------------------------------------------------ */

type AgendaCache = { scope: string; discoveredAt: string; productive: { uid: number; title: string }[] };
const CACHE_FILE = path.join(process.cwd(), ".cache", "openagenda-agendas.json");
const REDISCOVER_MS = 7 * 86_400_000;

function readCache(scope: string): AgendaCache | null {
  try {
    const c = JSON.parse(readFileSync(CACHE_FILE, "utf8")) as AgendaCache;
    return c.scope === scope ? c : null;
  } catch {
    return null;
  }
}

function writeCache(c: AgendaCache) {
  mkdirSync(path.dirname(CACHE_FILE), { recursive: true });
  writeFileSync(CACHE_FILE, JSON.stringify(c, null, 2));
}

export async function loadOpenAgenda(
  log = console.log,
  { rediscover = false } = {},
): Promise<{ events: ImportedEvent[]; complete: boolean }> {
  const key = process.env.OPENAGENDA_KEY?.trim();
  if (!key) throw new Error("OPENAGENDA_KEY manquante dans .env (clé publique : openagenda.com > Paramètres > API).");

  const scope = process.env.IMPORT_DEPARTMENTS || "PACA";
  const cache = readCache(scope);
  const fresh = cache && !rediscover && Date.now() - new Date(cache.discoveredAt).getTime() < REDISCOVER_MS;
  const fullScan = !fresh && !process.env.OPENAGENDA_AGENDAS;

  const agendas = fresh ? cache.productive : await discoverAgendas(key, log);
  if (fresh) log(`  OpenAgenda : ${agendas.length} agendas mémorisés (découverte complète le ${cache.discoveredAt.slice(0, 10)}, refaite après 7 jours ou avec --rediscover)`);

  const byUid = new Map<number, OAEvent>();
  const productive = new Map<number, string>();
  let i = 0;
  let failures = 0;
  for (const a of agendas) {
    i++;
    try {
      const events = await fetchAgendaEvents(key, a.uid);
      for (const e of events) byUid.set(e.uid, e); // un événement peut être sur plusieurs agendas
      if (events.some((e) => mapOpenAgendaEvent(e).length)) productive.set(a.uid, a.title);
    } catch (err) {
      failures++;
      log(`  ⚠ agenda ${a.uid} (${a.title}) ignoré : ${(err as Error).message}`);
    }
    if (i % 50 === 0) log(`  … ${i}/${agendas.length} agendas lus, ${productive.size} avec des lotos`);
  }

  if (fullScan && !failures) {
    writeCache({ scope, discoveredAt: new Date().toISOString(), productive: [...productive].map(([uid, title]) => ({ uid, title })) });
    log(`  OpenAgenda : ${productive.size} agendas utiles mémorisés pour les prochains imports`);
  }

  const events = [...byUid.values()].flatMap(mapOpenAgendaEvent);
  log(`  OpenAgenda : ${byUid.size} événements lus → ${events.length} lotos dans la zone`);
  return { events, complete: failures === 0 };
}

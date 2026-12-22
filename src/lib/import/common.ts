/**
 * Briques communes aux imports (OpenAgenda, DATAtourisme).
 * Exécuté hors de Next.js (scripts/import.ts) : pas d'import "server-only" ici.
 */
import type { PrismaClient } from "@prisma/client";
import { departmentFromPostalCode, geocodePlace } from "../geocode";
import { normalize, slugify } from "../geo";

export type ImportSource = "openagenda" | "datatourisme";

export type ImportedEvent = {
  source: ImportSource;
  externalId: string;
  title: string;
  startsAt: Date;
  timeConfirmed: boolean;
  doorsOpen: string | null;
  venue: string;
  address: string | null;
  city: string;
  postalCode: string;
  lat: number | null;
  lng: number | null;
  cardPrice: string | null;
  info: string | null;
  contact: string | null;
  sourceUrl: string | null;
  sourceCredit: string;
  /** Nom d'organisateur explicite fourni par la source (rare). */
  organizerName: string | null;
  cancelled: boolean;
};

/* ------------------------------------------------------------------ */
/* Filtrage                                                            */
/* ------------------------------------------------------------------ */

// « Rifle » : nom du loto en Pays catalan.
const LOTO_RE = /\b(lotos?|quines?|super[- ]?loto|bingo[- ]?loto|rifles?)\b/i;
// Faux positifs fréquents : « Loto-Foot », « Lotus », jeux de la FDJ…
const NOT_LOTO_RE =
  /\b(loto[- ]?foot|fdj|fran[cç]aise des jeux|euromillions?|visite|atelier|exposition|conf[ée]rence|spectacle|lecture|mus[ée]e)\b/i;

export function isLoto(title: string, text = ""): boolean {
  const t = `${title}`;
  if (NOT_LOTO_RE.test(t)) return false;
  if (LOTO_RE.test(t)) return true;
  // Titre peu explicite : seulement pour un Téléthon / bingo dont la description parle clairement de loto
  // (évite les fêtes, marchés, repas… qui citent un loto parmi d'autres animations).
  return /t[ée]l[ée]thon|bingo/i.test(t) && /\b(loto|quine)\b/i.test(text) && /\bcartons?\b/i.test(text);
}

/** Départements à importer (IMPORT_DEPARTMENTS="83,13" pour restreindre). Défaut : toute la France. */
export function wantedDepartments(): Set<string> | null {
  const raw = (process.env.IMPORT_DEPARTMENTS || "all").trim();
  if (raw.toLowerCase() === "all") return null;
  return new Set(raw.split(/[,\s]+/).filter(Boolean));
}

export function inDepartments(postalCode: string, depts: Set<string> | null): boolean {
  if (!depts) return true;
  return /^\d{5}$/.test(postalCode) && depts.has(departmentFromPostalCode(postalCode));
}

/* ------------------------------------------------------------------ */
/* Extraction depuis le texte libre                                     */
/* ------------------------------------------------------------------ */

const HOUR = String.raw`(\d{1,2})\s*(?:h|H|:)\s*(\d{2})?`;

function toHHMM(h: string, m?: string): string | null {
  const hh = Number(h);
  const mm = Number(m ?? 0);
  if (hh > 23 || mm > 59) return null;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

/** Repère « ouverture des portes 13h30 » et « début du tirage à 14h30 » dans une description. */
export function extractTimes(text: string): { doors: string | null; start: string | null } {
  const doors = text.match(new RegExp(String.raw`ouverture[^.\n\d]{0,40}?` + HOUR, "i"));
  const start = text.match(
    new RegExp(String.raw`(?:d[ée]but|tirage|1(?:[eè]re|er)\s+partie|parties?|loto)[^.\n\d]{0,30}?(?:à|a|dès|des)?\s*` + HOUR, "i"),
  );
  return {
    doors: doors ? toHHMM(doors[1], doors[2]) : null,
    start: start ? toHHMM(start[1], start[2]) : null,
  };
}

/** Extrait la phrase qui parle du prix des cartons (« 4€ le carton - 10€ les 3 »). */
export function extractCardPrice(text: string): string | null {
  const sentences = text.split(/[\n\r]+|(?<=[.!])\s+/);
  const hit = sentences.find((s) => /cartons?|plaques?/i.test(s) && /\d\s*(?:€|euros?)/i.test(s));
  return hit ? hit.trim().replace(/\s+/g, " ").slice(0, 200) : null;
}

export function cleanText(s: string | null | undefined, max = 2000): string | null {
  if (!s) return null;
  const t = s
    .replace(/\r/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return t ? (t.length > max ? `${t.slice(0, max - 1)}…` : t) : null;
}

/* ------------------------------------------------------------------ */
/* Organisateur                                                        */
/* ------------------------------------------------------------------ */

/** Mot entier, compatible avec les lettres accentuées (\b de JS ne gère que l'ASCII). */
const word = (alternatives: string) => new RegExp(`(?<![\\p{L}\\d])(?:${alternatives})(?![\\p{L}\\d])`, "iu");

const ORG_KEYWORDS = word(
  "club|association|asso|amicale|comit[ée]|foyer|[ée]cole|ape|apel|fcpe|union|soci[ée]t[ée]|cercle|f[ée]d[ée]ration|sporting|football|foot|rugby|basket|hand|handball|tennis|judo|boules?|bouliste|p[ée]tanque|chorale|fanfare|harmonie|pompiers|anciens|a[îi]n[ée]s|parents|coll[eè]ge|lyc[ée]e|oustau|ccas|paroisse|scouts?|olympique|us|stade|admr|avf|rotary|lions|parti|section|coop[ée]rative|ehpad|r[ée]sidence|secours|croix|amis|confr[ée]rie|f[ée]libre|felibren|roudelet|fc|cf|rc|a\\.s\\.?|acca|kiwanis|majorettes|volley|cyclisme|natation",
);
const NOT_ORGANIZER = /(office (de|du) tourisme|^ot\b|tourisme|t[ée]l[ée]thon|mairie de .+ - service|r[ée]serv|inscri|billet|renseign|contact|informations?\b)/i;

/** Mots seuls ou tronqués qui ne désignent aucune structure (« FOOT », « FOOT & de la pétanque »). */
const TOO_VAGUE = /^(foot|football|club|rugby|hand|judo|tennis|asso)(\s*(&|et)\s.*)?$/i;

/**
 * Devine l'organisateur : nom explicite de la source, sinon motif
 * « Loto du Club X » / « Super loto de l'Amicale Y » dans le titre.
 * Ne renvoie un nom que s'il ressemble à une structure (club, association…).
 */
export function guessOrganizerName(title: string, explicit?: string | null): string | null {
  if (explicit) {
    // « LOTO Organisé PAR le Comité des Reines de Cœur » → « Comité des Reines de Cœur »
    const cleaned = explicit.replace(
      /^\s*(?:super\s+|grand\s+)?(?:loto|quine)\s+(?:organis[ée]e?\s+)?par\s+(?:le\s+|la\s+|les\s+|l['’]\s*)?/i,
      "",
    );
    if (!NOT_ORGANIZER.test(cleaned) && ORG_KEYWORDS.test(cleaned) && !TOO_VAGUE.test(tidyName(cleaned))) return tidyName(cleaned);
  }

  // « Loto - US Saujon Football »
  const dash = title.match(/^\s*(?:super\s+|grand\s+)?loto\s*[-–:]\s*(.{3,80})$/i);
  if (dash && ORG_KEYWORDS.test(dash[1]) && dash[1].trim().split(/\s+/).length >= 2 && !NOT_ORGANIZER.test(dash[1]))
    return tidyName(dash[1]);

  const m = title.match(
    /\b(?:super\s+|grand\s+|m[ée]ga\s+|traditionnel\s+)?(?:loto|quine)s?\b(?:\s+(?:annuel|de no[eë]l|du t[ée]l[ée]thon|g[ée]ant))?\s+(?:organis[ée]e?\s+par\s+|du\s+|de\s+la\s+|de\s+l['’]\s*|des\s+|de\s+|par\s+)(.{3,90})$/i,
  );
  if (!m) return null;
  const candidate = tidyName(m[1]).replace(/^(le|la|les|l['’])\s*/i, "");
  if (!candidate || NOT_ORGANIZER.test(candidate) || !ORG_KEYWORDS.test(candidate) || TOO_VAGUE.test(candidate)) return null;
  // Un mot-clé seul (« Foot », « Club », « École ») est trop vague pour créer une fiche.
  // (sauf les sigles comme « ADMR »).
  if (candidate.split(/\s+/).length < 2 && !/^[A-Z]{3,6}$/.test(candidate)) return null;
  return candidate.charAt(0).toUpperCase() + candidate.slice(1);
}

function tidyName(s: string): string {
  let t = s
    .replace(/\s+[-–—|:,]\s+.*$/, "") // « Club X - Hyères » → « Club X »
    .replace(/\s*\(.*?\)\s*/g, " ")
    .replace(/\b(20\d{2})\b/g, "")
    .replace(/[!?.…]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  // Titres en majuscules : « LOTO DU CLUB L'OUSTAU » → « Club l'Oustau »
  // (les sigles courts comme « ADMR », « AVF » restent en majuscules)
  if (t === t.toUpperCase() && /\p{L}{6,}/u.test(t))
    t = t
      .split(" ")
      .map((w) =>
        /^(DU|DE|DES|LA|LE|LES|ET|AU|AUX|D'|L')$/.test(w)
          ? w.toLowerCase()
          : w.length <= 4 && !/['’]/.test(w)
            ? w
            : w.toLowerCase().replace(/(^|['’-])\p{L}/gu, (c) => c.toUpperCase()),
      )
      .join(" ");
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const GENERIC_NAMES =
  /^(comit[ée] des f[êe]tes|foyer rural|amicale la[iï]que|club des a[îi]n[ée]s|club du 3[eè]m?e? [âa]ge|association des parents d.[ée]l[èe]ves|ape|apel|fcpe|sapeurs[- ]pompiers|amicale des sapeurs[- ]pompiers|anciens combattants|union sportive|association sportive|comit[ée] d.animation|amicale des [ée]coles)$/i;

/** « Comité des fêtes » seul est ambigu : on précise la commune (« Comité des fêtes de Garlin »). */
export function withCity(name: string, city: string): string {
  return GENERIC_NAMES.test(name.trim()) ? `${name.trim()} de ${city}` : name;
}

function guessKind(name: string): string {
  if (/comit[ée] des f[êe]tes/i.test(name)) return "COMITE_DES_FETES";
  if (word("[ée]cole|ape|apel|fcpe|parents|coll[eè]ge|lyc[ée]e").test(name)) return "ECOLE";
  if (
    word("sporting|football|foot|rugby|basket|hand|handball|tennis|judo|boules?|bouliste|p[ée]tanque|olympique|us|stade|twirling|nautique|cycliste|taurin").test(name)
  )
    return "CLUB_SPORTIF";
  return "ASSOCIATION";
}

type OrgCache = { id: string; name: string; norm: string; city: string; department: string }[];

async function findOrCreateOrganizer(
  prisma: PrismaClient,
  cache: OrgCache,
  name: string,
  ev: ImportedEvent,
  dryRun: boolean,
): Promise<string | null> {
  const norm = normalize(name);
  const dept = departmentFromPostalCode(ev.postalCode);
  const nCity = normalize(ev.city);
  // Même nom (normalisé) dans le même département, ou nom inclus dans l'autre dans la même ville.
  const hit =
    cache.find((o) => o.norm === norm && o.department === dept) ??
    cache.find((o) => normalize(o.city) === nCity && (o.norm.includes(norm) || norm.includes(o.norm)));
  if (hit) return hit.id;
  if (dryRun) return null;

  let slug = slugify(`${name} ${ev.city}`) || "organisateur";
  for (let i = 2; await prisma.organizer.findUnique({ where: { slug } }); i++) slug = `${slugify(`${name} ${ev.city}`)}-${i}`;

  const created = await prisma.organizer.create({
    data: {
      slug,
      name,
      kind: guessKind(name),
      city: ev.city,
      postalCode: ev.postalCode,
      department: dept,
      usualVenue: ev.venue,
      address: ev.address,
      lat: ev.lat,
      lng: ev.lng,
      description: `Fiche créée automatiquement à partir d'une annonce ${ev.source === "openagenda" ? "OpenAgenda" : "DATAtourisme"}.`,
    },
  });
  cache.push({ id: created.id, name, norm, city: ev.city, department: dept });
  return created.id;
}

/* ------------------------------------------------------------------ */
/* Enregistrement                                                       */
/* ------------------------------------------------------------------ */

export type ImportStats = {
  source: ImportSource;
  seen: number;
  created: number;
  updated: number;
  skippedPast: number;
  skippedNoLocation: number;
  cancelled: number;
  removed: number;
  withOrganizer: number;
  geocoded: number;
  duplicates: number;
  organizersGuessed: Set<string>;
};

/** Mots significatifs d'un titre (sans « loto », articles, années…). */
function titleWords(t: string): Set<string> {
  const stop = new Set(["loto", "lotos", "quine", "super", "grand", "du", "de", "des", "la", "le", "les", "l", "d", "et", "au", "a", "en"]);
  return new Set(
    normalize(t)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 1 && !stop.has(w) && !/^20\d\d$/.test(w)),
  );
}

/**
 * Cherche le même loto publié par une AUTRE source : même jour (± 3 h), à moins de 2 km,
 * avec des titres proches. Ne renvoie que les doublons créés avant `notAfter`
 * (la première source arrivée est conservée).
 */
async function findCrossSourceDuplicate(
  prisma: PrismaClient,
  ev: ImportedEvent & { lat: number; lng: number },
  notAfter: Date | null,
): Promise<{ id: string } | null> {
  const window = 3 * 3600_000;
  const candidates = await prisma.event.findMany({
    where: {
      source: { not: ev.source },
      startsAt: { gte: new Date(ev.startsAt.getTime() - window), lte: new Date(ev.startsAt.getTime() + window) },
      lat: { gte: ev.lat - 0.02, lte: ev.lat + 0.02 },
      lng: { gte: ev.lng - 0.03, lte: ev.lng + 0.03 },
      ...(notAfter ? { createdAt: { lt: notAfter } } : {}),
    },
    select: { id: true, title: true },
  });
  const a = titleWords(ev.title);
  for (const c of candidates) {
    const b = titleWords(c.title);
    const common = [...a].filter((w) => b.has(w)).length;
    const similar = a.size === 0 || b.size === 0 ? normalize(ev.title) === normalize(c.title) : common / Math.min(a.size, b.size) >= 0.6;
    if (similar) return { id: c.id };
  }
  return null;
}

export async function saveEvents(
  prisma: PrismaClient,
  source: ImportSource,
  events: ImportedEvent[],
  { dryRun = false, removeMissing = true }: { dryRun?: boolean; removeMissing?: boolean } = {},
): Promise<ImportStats> {
  const stats: ImportStats = {
    source,
    seen: events.length,
    created: 0,
    updated: 0,
    skippedPast: 0,
    skippedNoLocation: 0,
    cancelled: 0,
    removed: 0,
    withOrganizer: 0,
    geocoded: 0,
    duplicates: 0,
    organizersGuessed: new Set(),
  };
  const now = Date.now();
  const cache: OrgCache = (
    await prisma.organizer.findMany({ select: { id: true, name: true, city: true, department: true } })
  ).map((o) => ({ ...o, norm: normalize(o.name) }));

  const keep = new Set<string>();

  for (const ev of events) {
    keep.add(ev.externalId);
    if (ev.startsAt.getTime() < now - 4 * 3600_000) {
      stats.skippedPast++;
      continue;
    }

    const existing = await prisma.event.findUnique({
      where: { source_externalId: { source, externalId: ev.externalId } },
      select: { id: true, organizerId: true, lat: true, lng: true, createdAt: true, _count: { select: { reviews: true } } },
    });

    if (ev.cancelled) {
      stats.cancelled++;
      if (existing && !dryRun) await prisma.event.delete({ where: { id: existing.id } }).catch(() => {});
      continue;
    }

    // Coordonnées manquantes : géocodage via l'API Adresse.
    let { lat, lng } = ev;
    if ((lat == null || lng == null) && existing?.lat != null) {
      lat = existing.lat;
      lng = existing.lng;
    }
    if (lat == null || lng == null) {
      const geo = await geocodePlace({ address: ev.address, venue: ev.venue, city: ev.city, postalCode: ev.postalCode });
      if (geo) {
        lat = geo.lat;
        lng = geo.lng;
        stats.geocoded++;
      }
    }
    if (lat == null || lng == null) {
      stats.skippedNoLocation++;
      continue;
    }
    const withCoords = { ...ev, lat, lng };

    // Même loto déjà publié par une autre source (ex : DATAtourisme ET OpenAgenda) : on garde le premier connu.
    const dup = await findCrossSourceDuplicate(prisma, withCoords, existing?.createdAt ?? null);
    if (dup) {
      stats.duplicates++;
      if (existing && !existing._count.reviews && !dryRun) await prisma.event.delete({ where: { id: existing.id } });
      continue;
    }

    // Organisateur : on ne remplace jamais un rattachement fait par la communauté.
    let organizerId = existing?.organizerId ?? null;
    const rawGuess = organizerId ? null : guessOrganizerName(ev.title, ev.organizerName);
    const guessed = rawGuess ? withCity(rawGuess, ev.city) : null;
    if (guessed) organizerId = await findOrCreateOrganizer(prisma, cache, guessed, withCoords, dryRun);
    if (organizerId || guessed) stats.withOrganizer++;
    if (dryRun && guessed) stats.organizersGuessed.add(guessed);

    const data = {
      title: ev.title.slice(0, 140),
      startsAt: ev.startsAt,
      timeConfirmed: ev.timeConfirmed,
      doorsOpen: ev.doorsOpen,
      venue: ev.venue.slice(0, 120),
      address: ev.address,
      city: ev.city,
      postalCode: ev.postalCode,
      department: departmentFromPostalCode(ev.postalCode),
      lat,
      lng,
      cardPrice: ev.cardPrice,
      info: ev.info,
      contact: ev.contact,
      sourceUrl: ev.sourceUrl && /^https?:/i.test(ev.sourceUrl) ? ev.sourceUrl : null,
      sourceCredit: ev.sourceCredit,
      importedAt: new Date(),
      organizerId,
    };

    if (dryRun) {
      if (existing) stats.updated++;
      else stats.created++;
      continue;
    }
    if (existing) {
      await prisma.event.update({ where: { id: existing.id }, data });
      stats.updated++;
    } else {
      await prisma.event.create({ data: { ...data, source, externalId: ev.externalId } });
      stats.created++;
    }
  }

  // Lotos futurs de cette source qui ont disparu chez elle (annulés / retirés), sans avis rattaché.
  if (removeMissing && events.length > 0) {
    const stale = await prisma.event.findMany({
      where: { source, startsAt: { gte: new Date() }, reviews: { none: {} } },
      select: { id: true, externalId: true },
    });
    const ids = stale.filter((e) => e.externalId && !keep.has(e.externalId)).map((e) => e.id);
    stats.removed = ids.length;
    if (ids.length && !dryRun) await prisma.event.deleteMany({ where: { id: { in: ids } } });
  }

  return stats;
}

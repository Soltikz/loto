/**
 * Import DATAtourisme (Licence Ouverte Etalab).
 *
 * Source par défaut : l'export quotidien public publié sur data.gouv.fr (sans compte).
 * Si DATATOURISME_FEED_URL contient l'URL de téléchargement d'un flux « JSON-LD »
 * créé sur diffuseur.datatourisme.fr, c'est elle qui est utilisée.
 *
 * Le fichier (≈ 700 Mo décompressé pour la France entière) est lu en flux.
 * En JSON-LD, un sous-objet déjà décrit ailleurs n'est parfois donné que par
 * sa référence {"@id": …} : on fait donc plusieurs passes pour les résoudre.
 */
import { createReadStream, createWriteStream, existsSync, mkdirSync, statSync } from "node:fs";
import { open } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";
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

const PUBLIC_EXPORT = "https://data.cquest.org/datatourisme/evenements.json.gz";
const CACHE_DIR = path.join(process.cwd(), ".cache");

type Node = Record<string, unknown>;

/* ------------------------------------------------------------------ */
/* Téléchargement + lecture en flux                                     */
/* ------------------------------------------------------------------ */

function sourceUrl(log: (s: string) => void): string {
  const v = process.env.DATATOURISME_FEED_URL?.trim();
  if (!v) return PUBLIC_EXPORT;
  if (/^https?:\/\//.test(v) || existsSync(v)) return v;
  log(
    "  ⚠ DATATOURISME_FEED_URL n'est pas une URL (identifiant seul ?). Utilisation de l'export public data.gouv.fr.\n" +
      "    Pour utiliser votre flux, copiez l'URL de téléchargement complète depuis diffuseur.datatourisme.fr.",
  );
  return PUBLIC_EXPORT;
}

/** Télécharge dans .cache/ (réutilisé pendant 20 h). Renvoie le chemin local. */
async function download(url: string, log: (s: string) => void): Promise<string> {
  if (!/^https?:\/\//.test(url)) return url; // fichier local
  mkdirSync(CACHE_DIR, { recursive: true });
  const file = path.join(CACHE_DIR, `datatourisme-${Buffer.from(url).toString("base64url").slice(-24)}.data`);
  if (existsSync(file) && Date.now() - statSync(file).mtimeMs < 20 * 3600_000) {
    log(`  DATAtourisme : fichier en cache (${(statSync(file).size / 1e6).toFixed(0)} Mo)`);
    return file;
  }
  log(`  DATAtourisme : téléchargement de ${url.replace(/[0-9a-f-]{20,}/gi, "…")}`);
  const res = await fetch(url, { signal: AbortSignal.timeout(15 * 60_000) });
  if (!res.ok || !res.body) throw new Error(`DATAtourisme : HTTP ${res.status}`);
  await pipeline(Readable.fromWeb(res.body as import("node:stream/web").ReadableStream), createWriteStream(file));
  log(`  DATAtourisme : ${(statSync(file).size / 1e6).toFixed(0)} Mo téléchargés`);
  return file;
}

async function isGzip(file: string): Promise<boolean> {
  const fh = await open(file, "r");
  const { buffer } = await fh.read(Buffer.alloc(2), 0, 2, 0);
  await fh.close();
  return buffer[0] === 0x1f && buffer[1] === 0x8b;
}

/**
 * Parcourt chaque objet de premier niveau : éléments de "@graph" (JSON-LD)
 * ou d'un tableau racine. Ne charge jamais tout le fichier en mémoire.
 */
async function forEachObject(file: string, onObject: (text: string) => void): Promise<void> {
  const raw = createReadStream(file);
  const stream = (await isGzip(file)) ? raw.pipe(createGunzip()) : raw;
  stream.setEncoding("utf8");

  let depth = 0;
  let inStr = false;
  let esc = false;
  let cur: string | null = null;
  let itemDepth = -1; // 1 si tableau racine, 2 si { "@graph": [ … ] }

  for await (const chunk of stream as AsyncIterable<string>) {
    let start = 0;
    for (let i = 0; i < chunk.length; i++) {
      const c = chunk[i];
      if (inStr) {
        if (esc) esc = false;
        else if (c === "\\") esc = true;
        else if (c === '"') inStr = false;
        continue;
      }
      if (c === '"') {
        inStr = true;
        continue;
      }
      if (c === "{" || c === "[") {
        if (itemDepth === -1 && depth === 0) itemDepth = c === "[" ? 1 : 2;
        if (depth === itemDepth && c === "{") {
          cur = "";
          start = i;
        }
        depth++;
      } else if (c === "}" || c === "]") {
        depth--;
        if (depth === itemDepth && cur !== null) {
          cur += chunk.slice(start, i + 1);
          onObject(cur);
          cur = null;
        }
      }
    }
    if (cur !== null) cur += chunk.slice(start);
  }
}

/* ------------------------------------------------------------------ */
/* Aides JSON-LD                                                       */
/* ------------------------------------------------------------------ */

const isRef = (v: unknown): v is { "@id": string } =>
  !!v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 1 && "@id" in (v as Node);

const arr = (v: unknown): unknown[] => (v == null ? [] : Array.isArray(v) ? v : [v]);

/** Valeur texte (préférence pour le français) d'un littéral JSON-LD. */
function str(v: unknown): string | null {
  const items = arr(v);
  const pick =
    items.find((x) => x && typeof x === "object" && (x as Node)["@language"] === "fr") ??
    items.find((x) => typeof x === "string" || (x && typeof x === "object" && "@value" in (x as Node)));
  if (pick == null) return null;
  if (typeof pick === "string") return pick;
  const val = (pick as Node)["@value"];
  return val == null ? null : String(val);
}

function strs(v: unknown): string[] {
  return arr(v)
    .map((x) => (typeof x === "string" ? x : x && typeof x === "object" ? (x as Node)["@value"] : null))
    .filter((x): x is string => typeof x === "string" && x.trim() !== "");
}

/** Remplace une référence {"@id"} par le nœud complet s'il est connu. */
function makeDeref(index: Map<string, Node>) {
  return (v: unknown): Node | null => {
    if (!v || typeof v !== "object" || Array.isArray(v)) return null;
    if (isRef(v)) return index.get(v["@id"]) ?? null;
    return v as Node;
  };
}

const REF_KEYS = [
  "takesPlaceAt",
  "isLocatedAt",
  "schema:address",
  "schema:geo",
  "schema:openingHoursSpecification",
  "hasContact",
  "hasBookingContact",
  "hasBeenPublishedBy",
  "hasDescription",
  "schema:offers",
  "offers",
  "schema:priceSpecification",
];

/** Collecte les références non résolues des clés utiles, en profondeur. */
function collectRefs(n: Node, out: Set<string>, index: Map<string, Node>) {
  for (const k of REF_KEYS) {
    for (const v of arr(n[k])) {
      if (isRef(v)) {
        if (!index.has(v["@id"])) out.add(v["@id"]);
        else collectRefs(index.get(v["@id"])!, out, index);
      } else if (v && typeof v === "object") collectRefs(v as Node, out, index);
    }
  }
}

function indexNodes(v: unknown, wanted: Set<string>, index: Map<string, Node>) {
  if (Array.isArray(v)) return v.forEach((x) => indexNodes(x, wanted, index));
  if (!v || typeof v !== "object") return;
  const n = v as Node;
  const id = n["@id"];
  if (typeof id === "string" && wanted.has(id) && Object.keys(n).length > 1) index.set(id, n);
  for (const x of Object.values(n)) indexNodes(x, wanted, index);
}

/* ------------------------------------------------------------------ */
/* Conversion                                                           */
/* ------------------------------------------------------------------ */

const ADDRESS_RE = /^\s*\d|\b(rue|avenue|av\.?|bd|boulevard|cours|place|chemin|route|impasse|all[ée]e|quai|square|lieu[- ]dit|quartier|zone|za|zi)\b/i;
const VENUE_RE = /\b(salle|espace|foyer|club|gymnase|complexe|maison|centre|halle|h[ôo]tel|restaurant|caf[ée]|cercle|chapiteau|stade|boulodrome|mairie|[ée]glise|auditorium|palais|th[ée][âa]tre)\b/i;

function mapNode(n: Node, deref: (v: unknown) => Node | null): ImportedEvent[] {
  const id = String(n["@id"] ?? "");
  const title = (str(n["rdfs:label"]) ?? "").trim();

  const descNode = deref(n["hasDescription"]) ?? deref(n["owl:topObjectProperty"]);
  const text = [
    str(n["rdfs:comment"]),
    descNode ? str(descNode["shortDescription"]) : null,
    descNode ? str(descNode["dc:description"]) : null,
  ]
    .filter(Boolean)
    .filter((s, i, a) => a.indexOf(s) === i)
    .join("\n");

  if (!title || !isLoto(title, text)) return [];

  // Lieu
  const place = deref(arr(n["isLocatedAt"])[0]);
  const address = place ? deref(arr(place["schema:address"])[0]) : null;
  const geo = place ? deref(place["schema:geo"]) : null;
  const postalCode = (address ? str(address["schema:postalCode"]) : null)?.trim() ?? "";
  const city = (address ? str(address["schema:addressLocality"]) : null)?.trim() ?? "";
  if (!/^\d{5}$/.test(postalCode) || !city) return [];
  if (!inDepartments(postalCode, wantedDepartments())) return [];

  const streetParts = address ? strs(address["schema:streetAddress"]).map((s) => s.replace(/\s+/g, " ").trim()) : [];
  const venuePart = streetParts.find((s) => VENUE_RE.test(s)) ?? streetParts.find((s) => !ADDRESS_RE.test(s));
  const addressPart = streetParts.find((s) => s !== venuePart && ADDRESS_RE.test(s)) ?? null;
  const placeName = place ? str(place["rdfs:label"]) : null;
  const venue = placeName || venuePart || addressPart || city;

  const lat = geo ? Number(str(geo["schema:latitude"])) : NaN;
  const lng = geo ? Number(str(geo["schema:longitude"])) : NaN;

  // Horaires
  const opening = place ? deref(arr(place["schema:openingHoursSpecification"])[0]) : null;
  const openingTime = opening ? str(opening["schema:opens"]) : null;
  const fromText = extractTimes(text);

  type Slot = { date: string; time: string | null };
  const slots: Slot[] = [];
  for (const p of arr(n["takesPlaceAt"]).map(deref)) {
    if (!p) continue;
    const date = str(p["startDate"]);
    if (date) slots.push({ date: date.slice(0, 10), time: str(p["startTime"]) });
  }
  if (!slots.length) for (const d of strs(n["schema:startDate"])) slots.push({ date: d.slice(0, 10), time: null });

  // Contact / organisateur explicite
  const contacts = [...arr(n["hasContact"]), ...arr(n["hasBookingContact"])].map(deref).filter(Boolean) as Node[];
  const phone = contacts.map((c) => str(c["schema:telephone"])).find(Boolean);
  const email = contacts.map((c) => str(c["schema:email"])).find(Boolean);
  const homepage = contacts.map((c) => str(c["foaf:homepage"])).find(Boolean);
  const contactName = contacts.map((c) => str(c["schema:legalName"]) ?? str(c["foaf:title"])).find(Boolean) ?? null;

  const publisher = deref(n["hasBeenPublishedBy"]);
  const publisherName = publisher ? (str(publisher["schema:legalName"]) ?? str(publisher["foaf:title"])) : null;
  const sourceCredit = ["DATAtourisme", publisherName, "Licence Ouverte Etalab"].filter(Boolean).join(" · ");

  const seen = new Set<string>();
  return slots
    .filter((s) => (seen.has(s.date) ? false : (seen.add(s.date), true)))
    .slice(0, 12)
    .map((s) => {
      const time = (s.time ?? openingTime)?.slice(0, 5) ?? fromText.start;
      return {
        source: "datatourisme" as const,
        externalId: `${id}@${s.date}`,
        title,
        startsAt: parisToDate(s.date, time ?? "14:00"),
        timeConfirmed: !!time,
        doorsOpen: fromText.doors,
        venue,
        address: addressPart,
        city,
        postalCode,
        lat: Number.isFinite(lat) ? lat : null,
        lng: Number.isFinite(lng) ? lng : null,
        cardPrice: extractCardPrice(text),
        info: cleanText(text),
        contact: [phone, email].filter(Boolean).join(" · ") || null,
        sourceUrl: homepage ?? null,
        sourceCredit,
        organizerName: contactName,
        cancelled: /\b(annul[ée]e?|report[ée]e?)\b/i.test(title),
      };
    });
}

/* ------------------------------------------------------------------ */
/* Point d'entrée                                                       */
/* ------------------------------------------------------------------ */

const ID_RE = /"@id"\s*:\s*"([^"]+)"/g;

export async function loadDatatourisme(log = console.log): Promise<{ events: ImportedEvent[]; complete: boolean }> {
  const file = await download(sourceUrl(log), log);

  // Passe 1 : événements dont le titre ou le texte évoque un loto.
  const candidates: Node[] = [];
  let total = 0;
  await forEachObject(file, (t) => {
    total++;
    if (!/loto|quine/i.test(t)) return;
    const n = JSON.parse(t) as Node;
    const label = JSON.stringify(n["rdfs:label"] ?? "");
    if (/loto|quine/i.test(label) || /loto|quine/i.test(JSON.stringify(n["rdfs:comment"] ?? ""))) candidates.push(n);
  });
  log(`  DATAtourisme : ${total} objets lus, ${candidates.length} candidats « loto/quine »`);

  // Passes suivantes : résolution des références {"@id"} (3 passes max).
  const index = new Map<string, Node>();
  for (let pass = 2; pass <= 4; pass++) {
    const wanted = new Set<string>();
    for (const n of candidates) collectRefs(n, wanted, index);
    if (!wanted.size) break;
    await forEachObject(file, (t) => {
      for (const m of t.matchAll(ID_RE)) {
        if (wanted.has(m[1])) {
          indexNodes(JSON.parse(t), wanted, index);
          return;
        }
      }
    });
    log(`  DATAtourisme : passe ${pass}, ${wanted.size} références à résoudre`);
  }

  const deref = makeDeref(index);
  const events = candidates.flatMap((n) => mapNode(n, deref));
  log(`  DATAtourisme : ${events.length} lotos dans la zone`);
  return { events, complete: true };
}

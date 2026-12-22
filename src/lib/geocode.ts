/**
 * Géocodage via l'API Adresse officielle (Base Adresse Nationale).
 * https://api-adresse.data.gouv.fr/search/ — gratuite, sans clé.
 * Repli automatique sur la Géoplateforme IGN (même format de réponse),
 * vers laquelle le service a été migré.
 */

export type GeocodeResult = {
  lat: number;
  lng: number;
  label: string;
  city: string;
  postalCode: string;
  department: string;
  score: number;
};

type ApiFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    label: string;
    score: number;
    city?: string;
    postcode?: string;
    depcode?: string;
  };
};

type GeocodeOptions = {
  type?: "municipality" | "street" | "housenumber";
  postcode?: string;
  limit?: number;
};

const ENDPOINTS = [
  "https://api-adresse.data.gouv.fr/search/",
  "https://data.geopf.fr/geocodage/search",
];

export async function geocode(query: string, opts: GeocodeOptions = {}): Promise<GeocodeResult[]> {
  const q = query.trim();
  if (q.length < 3) return [];

  const params = new URLSearchParams({ q, limit: String(opts.limit ?? 1) });
  if (opts.type) params.set("type", opts.type);
  if (opts.postcode && /^\d{5}$/.test(opts.postcode)) params.set("postcode", opts.postcode);

  for (const base of ENDPOINTS) {
    try {
      const res = await fetch(`${base}?${params}`, {
        signal: AbortSignal.timeout(5000),
        next: { revalidate: 60 * 60 * 24 }, // cache 24 h côté Next
      });
      if (!res.ok) continue;
      const data = (await res.json()) as { features?: ApiFeature[] };
      return (data.features ?? []).map((f) => {
        const postalCode = f.properties.postcode ?? "";
        return {
          lng: f.geometry.coordinates[0],
          lat: f.geometry.coordinates[1],
          label: f.properties.label,
          city: f.properties.city ?? "",
          postalCode,
          department: f.properties.depcode ?? departmentFromPostalCode(postalCode),
          score: f.properties.score,
        };
      });
    } catch {
      // on tente l'endpoint suivant
    }
  }
  return [];
}

/** Premier résultat, ou null si rien de fiable n'est trouvé. */
export async function geocodeOne(query: string, opts: GeocodeOptions = {}): Promise<GeocodeResult | null> {
  const [first] = await geocode(query, { ...opts, limit: 1 });
  return first && first.score >= 0.3 ? first : null;
}

/**
 * Géocode une salle / adresse en essayant du plus précis au plus large :
 * adresse complète → salle + ville → ville seule.
 */
export async function geocodePlace(input: {
  address?: string | null;
  venue?: string | null;
  city: string;
  postalCode: string;
}): Promise<GeocodeResult | null> {
  const { address, venue, city, postalCode } = input;
  const attempts: [string, GeocodeOptions][] = [];
  if (address) attempts.push([`${address} ${postalCode} ${city}`, { postcode: postalCode }]);
  if (venue) attempts.push([`${venue} ${city}`, { postcode: postalCode }]);
  attempts.push([city, { type: "municipality", postcode: postalCode }]);

  for (const [q, opts] of attempts) {
    const r = await geocodeOne(q, opts);
    if (r) return r;
  }
  return null;
}

/**
 * Centre d'une zone saisie dans la recherche : nom de ville ou code postal.
 *
 * Piège des codes postaux : une commune qui en a plusieurs (Martigues 13500/13117,
 * Marseille 13001…13016, Toulon…) n'est indexée comme « commune » que sous l'un d'eux.
 * Si la recherche « commune » échoue, on cherche n'importe quelle adresse portant ce code
 * postal, puis on se recentre sur sa commune.
 */
export async function geocodeArea(query: string): Promise<GeocodeResult | null> {
  const q = query.trim();
  if (!/^\d{5}$/.test(q)) return geocodeOne(q, { type: "municipality" });

  const direct = await geocodeOne(q, { type: "municipality", postcode: q });
  if (direct) return direct;

  const any = (await geocode(q, { postcode: q, limit: 5 })).find((r) => r.postalCode === q);
  if (!any) return null;
  // Centre de la commune (plus pertinent qu'une rue au hasard), si elle est bien dans le même département.
  const commune = any.city ? await geocodeOne(any.city, { type: "municipality" }) : null;
  return commune && commune.department === any.department ? { ...commune, postalCode: q } : any;
}

/** Commune la plus proche d'un point (géocodage inverse). */
export async function reverseGeocode(lat: number, lng: number): Promise<{ city: string; postalCode: string } | null> {
  const params = new URLSearchParams({ lat: lat.toFixed(3), lon: lng.toFixed(3), limit: "1" });
  for (const base of ["https://api-adresse.data.gouv.fr/reverse/", "https://data.geopf.fr/geocodage/reverse"]) {
    try {
      const res = await fetch(`${base}?${params}`, {
        signal: AbortSignal.timeout(4000),
        next: { revalidate: 60 * 60 * 24 },
      });
      if (!res.ok) continue;
      const data = (await res.json()) as { features?: ApiFeature[] };
      const f = data.features?.[0];
      if (f?.properties.city) return { city: f.properties.city, postalCode: f.properties.postcode ?? "" };
      return null;
    } catch {
      // endpoint suivant
    }
  }
  return null;
}

export function departmentFromPostalCode(postalCode: string): string {
  const cp = postalCode.trim();
  if (cp.startsWith("97") || cp.startsWith("98")) return cp.slice(0, 3);
  if (cp.startsWith("20")) return Number(cp) < 20200 ? "2A" : "2B";
  return cp.slice(0, 2);
}

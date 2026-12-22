/**
 * Convertit une date + heure « murale » de Paris (ex : 2026-12-12 14:30)
 * en instant UTC, quel que soit le fuseau du serveur (gère l'heure d'été).
 */
export function parisToDate(date: string, time = "00:00"): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh || 0, mm || 0);
  // Décalage de Paris à cet instant (en minutes), calculé deux fois pour les bascules d'heure.
  let ts = guess - parisOffsetMinutes(guess) * 60_000;
  ts = guess - parisOffsetMinutes(ts) * 60_000;
  return new Date(ts);
}

function parisOffsetMinutes(ts: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Paris",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(ts));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return Math.round((asUtc - Math.floor(ts / 60_000) * 60_000) / 60_000);
}

/** Date AAAA-MM-JJ du jour à Paris. */
export function parisToday(): string {
  return new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
}

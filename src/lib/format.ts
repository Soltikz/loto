const TZ = "Europe/Paris";

// Créer un Intl.DateTimeFormat est coûteux : on les crée une fois et on les réutilise.
const formatters = new Map<string, Intl.DateTimeFormat>();
function formatter(locale: string, o: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = locale + JSON.stringify(o);
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, { ...o, timeZone: TZ });
    formatters.set(key, f);
  }
  return f;
}

const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => formatter("fr-FR", o).format(d);

export function formatDateLong(d: Date): string {
  return fmt(d, { weekday: "long", day: "numeric", month: "long" });
}

export function formatDateShort(d: Date): string {
  return fmt(d, { day: "numeric", month: "short", year: "numeric" });
}

export function formatTime(d: Date): string {
  return fmt(d, { hour: "2-digit", minute: "2-digit" }).replace(":", "h");
}

export function formatHHMM(s: string | null | undefined): string | null {
  return s ? s.replace(":", "h") : null;
}

/** Éléments d'une pastille calendrier : { day: "14", month: "déc.", weekday: "sam." } */
export function datePill(d: Date) {
  return {
    day: fmt(d, { day: "numeric" }),
    month: fmt(d, { month: "short" }),
    weekday: fmt(d, { weekday: "short" }),
  };
}

/** Jour calendaire à Paris, en nombre de jours depuis l'époque Unix. */
function dayNumber(d: Date): number {
  const [y, m, day] = formatter("fr-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(d).split("-");
  return Date.UTC(Number(y), Number(m) - 1, Number(day)) / 86_400_000;
}

export function relativeDays(d: Date): string | null {
  const diff = dayNumber(d) - dayNumber(new Date());
  if (diff === 0) return "Aujourd'hui";
  if (diff === 1) return "Demain";
  if (diff > 1 && diff < 7) return `Dans ${diff} jours`;
  return null;
}

const rtf = new Intl.RelativeTimeFormat("fr-FR", { numeric: "auto" });

export function timeAgo(d: Date): string {
  const s = Math.round((Date.now() - d.getTime()) / 1000);
  if (s < 3600) return rtf.format(-Math.max(1, Math.round(s / 60)), "minute");
  if (s < 86400) return rtf.format(-Math.round(s / 3600), "hour");
  if (s < 86400 * 30) return rtf.format(-Math.round(s / 86400), "day");
  if (s < 86400 * 365) return rtf.format(-Math.round(s / (86400 * 30)), "month");
  return rtf.format(-Math.round(s / (86400 * 365)), "year");
}

/** Jour calendaire à Paris au format AAAA-MM-JJ. */
export function parisDay(d: Date): string {
  return formatter("fr-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** N'accepte que les liens http(s) (les URL viennent de sources externes). */
export function safeHttpUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

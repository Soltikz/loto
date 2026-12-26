import Link from "next/link";
import { CalendarDays, Map, Users } from "lucide-react";

const TABS = [
  { key: "lotos", href: "/lotos", label: "Prochains lotos", short: "Agenda", icon: CalendarDays },
  { key: "organisateurs", href: "/organisateurs", label: "Organisateurs & avis", short: "Organisateurs", icon: Users },
  { key: "carte", href: "/carte", label: "Carte", short: "Carte", icon: Map },
] as const;

/** Onglets de double navigation ; conservent les filtres de l'URL. */
export function ViewTabs({ current, query }: { current: (typeof TABS)[number]["key"]; query?: string }) {
  return (
    <div className="view-tabs mb-4 grid grid-cols-3 gap-1 rounded-2xl bg-slate-200/70 p-1">
      {TABS.map(({ key, href, label, short, icon: Icon }) => {
        const active = key === current;
        return (
          <Link
            key={key}
            href={query ? `${href}?${query}` : href}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-sm font-semibold transition ${
              active ? "bg-white text-brand-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
            aria-current={active ? "page" : undefined}
          >
            <Icon size={16} className="shrink-0" />
            <span className="sm:hidden">{short}</span>
            <span className="hidden sm:inline">{label}</span>
          </Link>
        );
      })}
    </div>
  );
}

export function toQuery(sp: Record<string, string | string[] | undefined>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    const val = Array.isArray(v) ? v[0] : v;
    if (val && ["q", "dept", "rayon", "noteMin", "tri", "lat", "lng"].includes(k)) p.set(k, val);
  }
  return p.toString();
}

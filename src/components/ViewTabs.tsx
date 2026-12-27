import Link from "next/link";
import { CalendarDays, Map, Users } from "lucide-react";
import { OngletsPastille } from "@/components/OngletsPastille";

const TABS = [
  { key: "lotos", href: "/lotos", label: "Prochains lotos", short: "Agenda", icon: CalendarDays },
  { key: "organisateurs", href: "/organisateurs", label: "Organisateurs & avis", short: "Organisateurs", icon: Users },
  { key: "carte", href: "/carte", label: "Carte", short: "Carte", icon: Map },
] as const;

type Onglet = (typeof TABS)[number];

const CLASSE = "onglet flex items-center min-w-0 justify-center gap-1 rounded-xl px-0.5 py-2 text-[13px] font-semibold sm:gap-1.5 sm:px-2 sm:text-sm";

function Libelle({ onglet: { label, short, icon: Icon } }: { onglet: Onglet }) {
  return (
    <>
      <Icon size={16} className="hidden shrink-0 min-[400px]:block" />
      <span className="sm:hidden">{short}</span>
      <span className="hidden sm:inline">{label}</span>
    </>
  );
}

/** Onglets de double navigation ; conservent les filtres de l'URL. */
export function ViewTabs({ current, query }: { current: Onglet["key"]; query?: string }) {
  return (
    <div className="view-tabs relative mb-4 grid grid-cols-3 gap-1 rounded-2xl bg-slate-200/70 p-1">
      {TABS.map((onglet) => (
        <Link
          key={onglet.key}
          href={query ? `${onglet.href}?${query}` : onglet.href}
          className={`${CLASSE} text-slate-600 transition-colors hover:text-slate-900`}
          aria-current={onglet.key === current ? "page" : undefined}
        >
          <Libelle onglet={onglet} />
        </Link>
      ))}
      {/* Copie des libellés en clair sur fond foncé, visible seulement dans la pastille. */}
      <OngletsPastille index={TABS.findIndex((o) => o.key === current)}>
        {TABS.map((onglet) => (
          <span key={onglet.key} className={CLASSE}>
            <Libelle onglet={onglet} />
          </span>
        ))}
      </OngletsPastille>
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

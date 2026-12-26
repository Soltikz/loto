"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Home, Map, Plus, Users } from "lucide-react";

const ITEMS = [
  { href: "/", label: "Accueil", icon: Home },
  { href: "/lotos", label: "Agenda", icon: CalendarDays },
  { href: "/ajouter", label: "Ajouter", icon: Plus, primary: true },
  { href: "/carte", label: "Carte", icon: Map },
  { href: "/organisateurs", label: "Avis", icon: Users },
];

/** Barre de navigation fixe en bas d'écran, sur mobile uniquement. */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {ITEMS.map(({ href, label, icon: Icon, primary }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                  active ? "text-brand-700" : "text-slate-500"
                }`}
              >
                {primary ? (
                  <span className="bottom-nav-add -mt-5 grid size-12 place-items-center rounded-full bg-brand-600 text-white shadow-lg ring-4 ring-white">
                    <Icon size={24} />
                  </span>
                ) : (
                  <Icon size={22} strokeWidth={active ? 2.4 : 1.8} />
                )}
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

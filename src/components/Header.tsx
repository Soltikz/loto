import Link from "next/link";
import { CalendarDays, LogIn, LogOut, Map, Plus, ShieldCheck, UserRound, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { logoutAction } from "@/actions/auth";
import { ThemeToggle } from "@/components/ThemeToggle";

export function Logo() {
  return (
    <Link href="/" className="site-logo flex items-center gap-2 font-extrabold tracking-tight text-slate-900">
      <span className="site-logo-ball grid size-8 place-items-center rounded-full bg-brand-600 text-sm text-white shadow-inner ring-2 ring-amber-300">
        90
      </span>
      <span className="text-lg">
        Loto<span className="text-brand-600">Avis</span>
      </span>
    </Link>
  );
}

const NAV = [
  { href: "/lotos", label: "Prochains lotos", icon: CalendarDays },
  { href: "/carte", label: "Carte", icon: Map },
  { href: "/organisateurs", label: "Organisateurs & avis", icon: Users },
];

export async function Header() {
  const session = await auth();
  const isAdmin = session?.user?.role === "ADMIN";
  const open = { reports: { some: { status: "OPEN" } } };
  const toModerate = isAdmin
    ? (await prisma.review.count({ where: open })) + (await prisma.event.count({ where: open }))
    : 0;
  return (
    <header className="site-header sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <Icon size={16} /> {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/ajouter" className="btn-primary hidden py-2! md:inline-flex">
            <Plus size={16} /> Contribuer
          </Link>
          <ThemeToggle />
          {isAdmin && (
            <Link
              href="/admin/moderation"
              className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              title="Modération"
              aria-label="Modération"
            >
              <ShieldCheck size={18} />
              {toModerate > 0 && (
                <span className="absolute -top-0.5 -right-0.5 grid size-4 place-items-center rounded-full bg-red-600 text-[10px] font-bold text-white">
                  {toModerate}
                </span>
              )}
            </Link>
          )}
          {session?.user ? (
            <form action={logoutAction} className="flex items-center gap-2">
              <Link
                href="/compte"
                className="flex items-center gap-1.5 rounded-lg p-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                title="Mon compte"
                aria-label="Mon compte"
              >
                <UserRound size={18} />
                <span className="hidden max-w-32 truncate sm:inline">{session.user.name}</span>
              </Link>
              <button
                type="submit"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                title="Se déconnecter"
                aria-label="Se déconnecter"
              >
                <LogOut size={18} />
              </button>
            </form>
          ) : (
            <Link
              href="/connexion"
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50"
            >
              <LogIn size={16} /> Connexion
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

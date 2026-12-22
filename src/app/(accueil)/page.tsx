import Link from "next/link";
import Form from "next/form";
import { ArrowRight, CalendarPlus, Map, MessageSquarePlus, Search } from "lucide-react";
import { EventCard } from "@/components/EventCard";
import { ReviewCard } from "@/components/ReviewCard";
import { EmptyState, SectionTitle } from "@/components/ui";
import { getRecentReviews, getUpcomingEvents, parseFilters } from "@/lib/queries";
import { getDeviceZone } from "@/lib/position";
import { NearMeControls } from "@/components/NearMe";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const filters = parseFilters({}, "date", await getDeviceZone());
  const [{ events, center, total: nearbyTotal }, reviews, total, organizerCount, reviewCount] = await Promise.all([
    getUpcomingEvents(filters, 5),
    getRecentReviews(4),
    prisma.event.count({ where: { hidden: false, startsAt: { gte: new Date() } } }),
    prisma.organizer.count(),
    prisma.review.count(),
  ]);
  const near = filters.zoneSource != null;

  return (
    <div className="space-y-8">
      {/* Bandeau de recherche */}
      <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-brand-700 via-brand-600 to-violet-600 px-5 py-8 text-white shadow-lg sm:px-8 sm:py-10">
        <div className="pointer-events-none absolute -top-8 -right-6 grid size-32 place-items-center rounded-full bg-amber-300/90 text-4xl font-black text-brand-900 shadow-xl sm:size-40 sm:text-5xl">
          90
        </div>
        <div className="relative max-w-xl">
          <h1 className="text-2xl leading-tight font-extrabold sm:text-4xl">
            Le bon loto, <br className="sm:hidden" />
            près de chez vous.
          </h1>
          <p className="mt-2 text-brand-100 sm:text-lg">
            L&apos;agenda des prochains lotos et les avis des joueurs sur les organisateurs : ambiance, rythme, lots,
            buvette…
          </p>
          <Form action="/lotos" className="mt-5 flex gap-2 rounded-2xl bg-white p-1.5 shadow-xl">
            <label className="relative flex-1">
              <span className="sr-only">Ville ou code postal</span>
              <Search size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
              <input
                name="q"
                placeholder="Ville ou code postal"
                className="w-full rounded-xl py-2.5 pr-2 pl-10 text-base text-slate-900 outline-none placeholder:text-slate-400"
              />
            </label>
            <select
              name="rayon"
              defaultValue="20"
              className="rounded-xl bg-slate-100 px-2 text-sm font-medium text-slate-700 outline-none"
              aria-label="Rayon"
            >
              <option value="0">Ville</option>
              <option value="10">10 km</option>
              <option value="20">20 km</option>
              <option value="50">50 km</option>
            </select>
            <button type="submit" className="btn-primary px-4">
              <span className="hidden sm:inline">Trouver</span>
              <ArrowRight size={18} className="sm:hidden" />
            </button>
          </Form>
          <p className="mt-3 text-sm text-brand-100">
            <strong className="text-white">{total}</strong> lotos à venir · <strong className="text-white">{organizerCount}</strong>{" "}
            organisateurs · <strong className="text-white">{reviewCount}</strong> avis
          </p>
        </div>
      </section>

      {/* Raccourcis */}
      <section className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { href: "/carte", icon: Map, label: "Voir la carte", color: "bg-emerald-50 text-emerald-700" },
          { href: "/avis/nouveau", icon: MessageSquarePlus, label: "Noter un loto", color: "bg-amber-50 text-amber-700" },
          { href: "/lotos/nouveau", icon: CalendarPlus, label: "Annoncer un loto", color: "bg-brand-50 text-brand-700" },
        ].map(({ href, icon: Icon, label, color }) => (
          <Link
            key={href}
            href={href}
            className="card flex flex-col items-center gap-2 p-3 text-center text-sm font-semibold text-slate-800 transition hover:shadow-md sm:flex-row sm:p-4 sm:text-left"
          >
            <span className={`grid size-10 place-items-center rounded-xl ${color}`}>
              <Icon size={20} />
            </span>
            {label}
          </Link>
        ))}
      </section>

      <section>
        <SectionTitle
          action={
            <Link href="/lotos" className="flex items-center gap-1 text-sm font-semibold text-brand-700">
              {near ? `Voir les ${nearbyTotal}` : "Tout l'agenda"} <ArrowRight size={15} />
            </Link>
          }
        >
          {near ? "Prochains lotos près de chez vous" : "Prochains lotos"}
        </SectionTitle>
        <div className="-mt-2 mb-3">
          <NearMeControls active={near} label={center?.place} rayon={filters.rayon} />
        </div>
        <div className="grid grid-cols-1 gap-3">
          {events.length ? (
            events.map((e) => <EventCard key={e.id} event={e} />)
          ) : (
            <EmptyState title={near ? `Aucun loto annoncé à moins de ${filters.rayon} km` : "Aucun loto annoncé pour le moment"}>
              {near && (
                <>
                  Élargissez le rayon dans{" "}
                  <Link href="/lotos" className="font-semibold text-brand-700">
                    l&apos;agenda
                  </Link>{" "}
                  ou{" "}
                </>
              )}
              <Link href="/lotos/nouveau" className="font-semibold text-brand-700">
                {near ? "annoncez un loto" : "Annoncez le premier !"}
              </Link>
            </EmptyState>
          )}
        </div>
      </section>

      <Link href="/lotos/passes" className="card flex items-center justify-between gap-3 p-4 transition hover:shadow-md">
        <span>
          <span className="block font-bold text-slate-900">Vous y étiez ? Notez-le</span>
          <span className="text-sm text-slate-600">Retrouvez les lotos récents près de chez vous.</span>
        </span>
        <ArrowRight size={18} className="shrink-0 text-brand-700" />
      </Link>

      <section>
        <SectionTitle
          action={
            reviews.length > 0 && (
              <Link href="/organisateurs?tri=recent" className="flex items-center gap-1 text-sm font-semibold text-brand-700">
                Tous les avis <ArrowRight size={15} />
              </Link>
            )
          }
        >
          Derniers avis
        </SectionTitle>
        {reviews.length ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {reviews.map((r) => (
              <ReviewCard key={r.id} review={r} showOrganizer detailed={false} />
            ))}
          </div>
        ) : (
          <div className="card flex flex-col items-center gap-3 px-6 py-8 text-center sm:flex-row sm:text-left">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-amber-100 text-2xl">⭐</span>
            <div className="flex-1">
              <p className="font-bold text-slate-900">Aucun avis pour l&apos;instant</p>
              <p className="text-sm text-slate-600">
                Vous êtes allé à un loto récemment ? Soyez le premier à noter son organisation, son ambiance et ses lots.
              </p>
            </div>
            <Link href="/avis/nouveau" className="btn-primary shrink-0">
              <MessageSquarePlus size={16} /> Noter un loto
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}

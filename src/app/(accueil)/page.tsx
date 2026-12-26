import Link from "next/link";
import Form from "next/form";
import { ArrowRight, CalendarPlus, Map, MessageSquarePlus, Search, Star } from "lucide-react";
import { EventCard } from "@/components/EventCard";
import { ReviewCard } from "@/components/ReviewCard";
import { EmptyState, SectionTitle } from "@/components/ui";
import { getRecentReviews, getUpcomingEvents, parseFilters } from "@/lib/queries";
import { getDeviceZone } from "@/lib/position";
import { NearMeControls } from "@/components/NearMe";
import { prisma } from "@/lib/prisma";
import { datePill } from "@/lib/format";

export const dynamic = "force-dynamic";

// Décor de l'affiche (aucune donnée réelle) : un carton de loto, "" = case vide, "*" = jeton posé.
const CARTON = "4,,23*,,41,56,,72*,,,15,,34,47*,,63,,85,8*,19,,38,,59*,,,90*".split(",");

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
  const next = events[0];
  const nextDate = next && datePill(next.startsAt);

  return (
    <div className="accueil">
      {/* Affiche et recherche */}
      <section className="affiche">
        <div className="affiche-grille">
          <h1>
            <span className="affiche-titre">Le bon loto,</span> <span className="affiche-bandeau">près de chez vous.</span>
          </h1>

          <div className="affiche-guichet">
            <p>
              L&apos;agenda des prochains lotos et les avis des joueurs sur les organisateurs : ambiance, rythme, lots,
              buvette…
            </p>
            <Form action="/lotos" className="mt-3 flex flex-wrap gap-2">
              <label className="relative min-w-0 flex-[1_1_100%]">
                <span className="sr-only">Ville ou code postal</span>
                <Search size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-500" />
                <input name="q" placeholder="Ville ou code postal" className="affiche-champ w-full pr-2 pl-10" />
              </label>
              <select name="rayon" defaultValue="20" className="affiche-champ px-2" aria-label="Rayon">
                <option value="0">Ville</option>
                <option value="10">10 km</option>
                <option value="20">20 km</option>
                <option value="50">50 km</option>
              </select>
              <button type="submit" className="btn-primary flex-1 px-4">
                Trouver <ArrowRight size={18} aria-hidden />
              </button>
            </Form>
          </div>

          <div className="affiche-decor">
            <div className="affiche-carton" aria-hidden>
              {CARTON.map((c, i) => (
                <i key={i} data-jeton={c.endsWith("*") || undefined}>
                  {c.replace("*", "")}
                </i>
              ))}
            </div>
            <div className="affiche-pied">
              {next && nextDate && (
                <Link href={`/lotos/${next.id}`} className="affiche-prochain">
                  <span className="sr-only">{next.title}, </span>
                  <span className="text-xs">Prochain</span>
                  <span className="text-4xl leading-none">{nextDate.day}</span>
                  <span className="text-sm">{nextDate.month}</span>
                </Link>
              )}
              <div className="affiche-boules" aria-hidden>
                {[8, 45, 73].map((n) => (
                  <span key={n}>
                    <b>{n}</b>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <p className="affiche-compteurs">
          <span>
            <strong>{total}</strong> lotos à venir
          </span>
          <span>
            <strong>{organizerCount}</strong> organisateurs
          </span>
          <span>
            <strong>{reviewCount}</strong> avis
          </span>
        </p>
      </section>

      {/* Raccourcis */}
      <section className="raccourcis" aria-label="Raccourcis">
        {[
          { href: "/carte", icon: Map, label: "Voir la carte", color: "bg-[#145C3D] text-[#FBF0DA]" },
          { href: "/avis/nouveau", icon: MessageSquarePlus, label: "Noter un loto", color: "bg-[#E04A1F] text-[#15110F]" },
          { href: "/lotos/nouveau", icon: CalendarPlus, label: "Annoncer un loto", color: "bg-[#9C1C12] text-[#FBF0DA]" },
        ].map(({ href, icon: Icon, label, color }) => (
          <Link key={href} href={href} className={`raccourci ${color}`}>
            <Icon size={24} aria-hidden />
            {label}
          </Link>
        ))}
      </section>

      <section className="accueil-colonne">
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
        <div className="programme">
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

      <Link href="/lotos/passes" className="bande-passes">
        <span className="accueil-colonne flex items-center justify-between gap-3">
          <span>
            <span className="block font-bold bande-passes-titre">Vous y étiez ? Notez-le</span>
            <span className="block">Retrouvez les lotos récents près de chez vous.</span>
          </span>
          <ArrowRight size={24} aria-hidden className="shrink-0" />
        </span>
      </Link>

      <section className="accueil-colonne">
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
          <div className="avis-colonnes">
            {reviews.map((r) => (
              <ReviewCard key={r.id} review={r} showOrganizer detailed={false} />
            ))}
          </div>
        ) : (
          <div className="avis-vide flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
            <span className="grid size-12 shrink-0 place-items-center avis-vide-boule">
              <Star size={22} aria-hidden />
            </span>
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

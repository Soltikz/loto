import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarPlus, CheckCircle2, MapPin, MessageSquarePlus } from "lucide-react";
import { EventCard } from "@/components/EventCard";
import { MapView } from "@/components/map/MapView";
import { ReviewCard } from "@/components/ReviewCard";
import { EmptyState, RatingPill, SectionTitle, Stars, TrustBadge } from "@/components/ui";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  BADGES,
  type BadgeKey,
  CRITERIA,
  formatRating,
  isWarning,
  ORGANIZER_KINDS,
  type OrganizerKind,
  reputation,
  REPUTATION_STYLES,
} from "@/lib/ratings";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ merci?: string }>;
};

async function load(slug: string) {
  return prisma.organizer.findUnique({
    where: { slug },
    include: {
      events: { where: { hidden: false, startsAt: { gte: new Date(Date.now() - 4 * 3600_000) } }, orderBy: { startsAt: "asc" } },
      reviews: { where: { hidden: false }, orderBy: { createdAt: "desc" }, include: { user: { select: { name: true } } } },
    },
  });
}

export async function generateMetadata({ params }: Props) {
  const o = await prisma.organizer.findUnique({
    where: { slug: (await params).slug },
    select: { name: true, city: true, reviewCount: true },
  });
  // notFound() ici (avant le streaming de la page) → vrai code HTTP 404.
  if (!o) notFound();
  return {
    title: `${o.name} (${o.city}) — avis`,
    description: `Prochains lotos de ${o.name} à ${o.city} et ${o.reviewCount} avis de joueurs : organisation, ambiance, lots, buvette, confort.`,
  };
}

export default async function OrganizerPage({ params, searchParams }: Props) {
  const [{ slug }, { merci }] = await Promise.all([params, searchParams]);
  const [o, viewer] = await Promise.all([load(slug), auth()]);
  if (!o) notFound();

  const n = o.reviews.length;
  const avgOf = (k: (typeof CRITERIA)[number]["key"]) => (n ? o.reviews.reduce((s, r) => s + r[k], 0) / n : null);
  const verdicts = Object.fromEntries(
    (Object.keys(BADGES) as BadgeKey[]).map((k) => [k, o.reviews.filter((r) => r.badge === k).length]),
  ) as Record<BadgeKey, number>;
  const rep = reputation(o.ratingAvg, o.reviewCount);

  const events = o.events.map((e) => ({
    ...e,
    distance: null,
    organizer: { id: o.id, slug: o.slug, name: o.name, ratingAvg: o.ratingAvg, reviewCount: o.reviewCount, lastReviewAt: o.lastReviewAt },
  }));

  const mapPoints =
    o.lat != null && o.lng != null
      ? [
          {
            id: o.id,
            kind: "venue" as const,
            lat: o.lat,
            lng: o.lng,
            title: o.usualVenue ?? o.name,
            subtitle: "Salle habituelle",
            place: `${o.city} (${o.postalCode})`,
            href: `/organisateurs/${o.slug}`,
            organizerName: o.name,
            organizerHref: `/organisateurs/${o.slug}`,
            ratingAvg: o.ratingAvg,
            reviewCount: o.reviewCount,
          },
        ]
      : [];

  return (
    <div className="space-y-6">
      {merci && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">
          <CheckCircle2 size={18} /> Merci ! Votre avis a bien été publié.
        </div>
      )}

      {isWarning(o.ratingAvg, o.reviewCount) && (
        <div className="rounded-xl bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200">
          <strong>⚠ Attention :</strong> cet organisateur reçoit des avis majoritairement négatifs
          ({formatRating(o.ratingAvg)}/5). Lisez les commentaires avant de vous déplacer.
        </div>
      )}

      {/* En-tête */}
      <section className="card overflow-hidden">
        <div className="h-2" style={{ background: REPUTATION_STYLES[rep].hex }} />
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-6">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-500">{ORGANIZER_KINDS[o.kind as OrganizerKind] ?? "Organisateur"}</p>
            <h1 className="text-2xl font-extrabold text-slate-900">{o.name}</h1>
            <p className="mt-1 flex items-center gap-1 text-slate-600">
              <MapPin size={16} className="text-slate-400" /> {o.city} ({o.postalCode})
              {o.usualVenue && <> · {o.usualVenue}</>}
            </p>
            {o.description && <p className="mt-2 text-sm text-slate-600">{o.description}</p>}
            <div className="mt-3">
              <TrustBadge avg={o.ratingAvg} count={o.reviewCount} />
            </div>
          </div>
          <div className="flex shrink-0 flex-row items-center gap-3 sm:flex-col sm:items-end">
            <RatingPill avg={o.ratingAvg} count={o.reviewCount} size="lg" />
            <Stars value={o.ratingAvg} size={20} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-slate-100 p-3 sm:flex sm:justify-end">
          <Link href={`/avis/nouveau?organisateur=${o.id}`} className="btn-primary">
            <MessageSquarePlus size={16} /> Donner mon avis
          </Link>
          <Link href={`/lotos/nouveau?organisateur=${o.id}`} className="btn-secondary">
            <CalendarPlus size={16} /> Annoncer un loto
          </Link>
        </div>
      </section>

      {/* Détail des notes */}
      {n > 0 && (
        <section className="grid gap-3 md:grid-cols-[1fr_auto]">
          <div className="card p-4">
            <h2 className="mb-3 font-bold">Détail des notes</h2>
            <ul className="space-y-2.5">
              {CRITERIA.map((c) => {
                const v = avgOf(c.key) ?? 0;
                const color = REPUTATION_STYLES[reputation(v, 1)].hex;
                return (
                  <li key={c.key}>
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="font-medium text-slate-700">{c.label}</span>
                      <span className="font-bold" style={{ color }}>
                        {formatRating(v)}
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full" style={{ width: `${(v / 5) * 100}%`, background: color }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="card p-4 md:w-56">
            <h2 className="mb-3 font-bold">Verdicts</h2>
            <ul className="space-y-2">
              {(Object.keys(BADGES) as BadgeKey[]).map((k) => (
                <li key={k} className="flex items-center justify-between gap-3 text-sm">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${BADGES[k].className}`}>
                    {BADGES[k].emoji} {BADGES[k].label}
                  </span>
                  <span className="font-bold text-slate-700">{verdicts[k]}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Prochains lotos */}
      <section>
        <SectionTitle>Prochains lotos</SectionTitle>
        {events.length ? (
          <div className="grid grid-cols-1 gap-3">
            {events.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </div>
        ) : (
          <EmptyState title="Aucun loto annoncé">
            <Link href={`/lotos/nouveau?organisateur=${o.id}`} className="font-semibold text-brand-700">
              Vous connaissez la prochaine date ? Annoncez-la.
            </Link>
          </EmptyState>
        )}
      </section>

      {mapPoints.length > 0 && (
        <section>
          <SectionTitle>Salle habituelle</SectionTitle>
          <MapView points={mapPoints} className="h-64" locate={false} zoom={14} />
        </section>
      )}

      <p className="text-sm text-slate-500">
        Vous représentez cet organisateur ? Vous avez un droit de réponse :{" "}
        <Link href="/charte-des-avis" className="font-semibold text-brand-700">
          voir comment l&apos;exercer
        </Link>
        .
      </p>

      {/* Avis */}
      <section id="avis" className="scroll-mt-20">
        <SectionTitle>
          {n} avis {n > 0 && <span className="text-sm font-medium text-slate-500">· du plus récent au plus ancien</span>}
        </SectionTitle>
        {n ? (
          <div className="grid grid-cols-1 gap-3">
            {o.reviews.map((r) => (
              <ReviewCard
                key={r.id}
                review={r}
                viewerId={viewer?.user?.id ?? null}
                canReply={viewer?.user?.role === "ADMIN"}
              />
            ))}
          </div>
        ) : (
          <EmptyState title="Pas encore d'avis">
            <Link href={`/avis/nouveau?organisateur=${o.id}`} className="font-semibold text-brand-700">
              Soyez le premier à noter cet organisateur.
            </Link>
          </EmptyState>
        )}
      </section>
    </div>
  );
}

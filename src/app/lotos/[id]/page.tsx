import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  DoorOpen,
  ExternalLink,
  Gift,
  Info,
  MapPin,
  MessageSquarePlus,
  Phone,
  Ticket,
} from "lucide-react";
import { MapView } from "@/components/map/MapView";
import { EventActions } from "@/components/EventActions";
import { canEditEvent } from "@/lib/permissions";
import { RatingPill, SectionTitle, Stars, TrustBadge } from "@/components/ui";
import { ReviewCard } from "@/components/ReviewCard";
import { formatDateLong, formatDateShort, formatHHMM, formatTime, parisDay, relativeDays, safeHttpUrl } from "@/lib/format";
import { auth } from "@/auth";
import { AssignOrganizerForm } from "@/components/forms/AssignOrganizerForm";
import { prisma } from "@/lib/prisma";
import { getOrganizerOptions } from "@/lib/queries";
import { isWarning } from "@/lib/ratings";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ nouveau?: string }>;
};

export async function generateMetadata({ params }: Props) {
  const e = await prisma.event.findUnique({
    where: { id: (await params).id },
    select: { title: true, city: true, startsAt: true, venue: true },
  });
  // notFound() ici (avant le streaming de la page) → vrai code HTTP 404.
  if (!e) notFound();
  return {
    title: `${e.title} — ${e.city}`,
    description: `Loto le ${formatDateLong(e.startsAt)} à ${e.city} (${e.venue}) : horaires, tarifs, lots et réputation de l'organisateur.`,
  };
}

export default async function EventPage({ params, searchParams }: Props) {
  const [{ id }, { nouveau }] = await Promise.all([params, searchParams]);
  const [e, session] = await Promise.all([
    prisma.event.findUnique({
      where: { id },
      include: { organizer: true, createdBy: { select: { name: true } } },
    }),
    auth(),
  ]);
  if (!e) notFound();
  const reviews = await prisma.review.findMany({
    where: { eventId: id, hidden: false },
    orderBy: { createdAt: "desc" },
    include: { user: { select: { name: true } } },
  });
  // Organisateurs du département, pour rattacher un loto importé sans organisateur.
  const nearbyOrganizers = e.organizer ? [] : await getOrganizerOptions({ department: e.department });

  const o = e.organizer;
  const past = e.startsAt.getTime() < Date.now();
  const soon = relativeDays(e.startsAt);
  const dayIso = parisDay(e.startsAt);
  const sourceUrl = safeHttpUrl(e.sourceUrl);
  const reviewHref = `/avis/nouveau?${o ? `organisateur=${o.id}&` : ""}evenement=${e.id}&date=${dayIso}`;

  return (
    <div className="space-y-5">
      {nouveau && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">
          <CheckCircle2 size={18} /> Loto publié ! Il apparaît déjà dans l&apos;agenda et sur la carte.
        </div>
      )}

      <section className="card p-4 sm:p-6">
        <div className="flex flex-wrap gap-1.5">
          {past ? (
            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-700">Terminé</span>
          ) : (
            soon && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 uppercase">{soon}</span>
            )
          )}
        </div>
        <h1 className="mt-1 text-2xl font-extrabold">{e.title}</h1>

        <ul className="mt-4 grid gap-2.5 text-slate-700 sm:grid-cols-2">
          <li className="flex items-start gap-2">
            <CalendarDays size={18} className="mt-0.5 shrink-0 text-brand-600" />
            <span className="inline-block font-semibold first-letter:uppercase">{formatDateLong(e.startsAt)}</span>
          </li>
          <li className="flex items-start gap-2">
            <Clock size={18} className="mt-0.5 shrink-0 text-brand-600" />
            <span>
              {e.timeConfirmed ? (
                <>
                  Début des parties <strong>{formatTime(e.startsAt)}</strong>
                </>
              ) : (
                <span className="text-amber-700">Horaire à confirmer auprès de l&apos;organisateur</span>
              )}
              {e.doorsOpen && (
                <span className="flex items-center gap-1 text-sm text-slate-500">
                  <DoorOpen size={14} /> Ouverture des portes {formatHHMM(e.doorsOpen)}
                </span>
              )}
            </span>
          </li>
          <li className="flex items-start gap-2 sm:col-span-2">
            <MapPin size={18} className="mt-0.5 shrink-0 text-brand-600" />
            <span>
              <strong>{e.venue}</strong>
              <span className="block text-sm text-slate-500">
                {e.address ? `${e.address}, ` : ""}
                {e.postalCode} {e.city}
              </span>
            </span>
          </li>
          {e.cardPrice && (
            <li className="flex items-start gap-2 sm:col-span-2">
              <Ticket size={18} className="mt-0.5 shrink-0 text-brand-600" />
              <span>{e.cardPrice}</span>
            </li>
          )}
          {e.prizes && (
            <li className="flex items-start gap-2 sm:col-span-2">
              <Gift size={18} className="mt-0.5 shrink-0 text-brand-600" />
              <span className="font-medium whitespace-pre-line">{e.prizes}</span>
            </li>
          )}
          {e.info && (
            <li className="flex items-start gap-2 sm:col-span-2">
              <Info size={18} className="mt-0.5 shrink-0 text-brand-600" />
              <span className="text-sm whitespace-pre-line">{e.info}</span>
            </li>
          )}
          {e.contact && (
            <li className="flex items-start gap-2 sm:col-span-2">
              <Phone size={18} className="mt-0.5 shrink-0 text-brand-600" />
              <span className="text-sm">{e.contact}</span>
            </li>
          )}
        </ul>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:flex">
          {e.lat != null && e.lng != null && (
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${e.lat},${e.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
            >
              <ExternalLink size={16} /> Itinéraire
            </a>
          )}
          <Link href={reviewHref} className="btn-secondary">
            <MessageSquarePlus size={16} /> {past ? "Noter ce loto" : "Noter après le loto"}
          </Link>
        </div>
        {e.createdBy && <p className="mt-3 text-xs text-slate-400">Annoncé par {e.createdBy.name}</p>}
        {e.sourceCredit && (
          <p className="mt-3 text-xs text-slate-400">
            Source : {e.sourceCredit}
            {sourceUrl && (
              <>
                {" · "}
                <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-slate-600">
                  annonce d&apos;origine
                </a>
              </>
            )}
            {e.importedAt && <> · mis à jour le {formatDateShort(e.importedAt)}</>}
          </p>
        )}
      </section>

      {e.hidden && (
        <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700 ring-1 ring-red-200">
          Annonce masquée : visible uniquement par les administrateurs.
        </p>
      )}
      <EventActions
        eventId={e.id}
        loggedIn={!!session?.user}
        canEdit={!!session?.user && canEditEvent(e, session.user)}
        canDelete={
          session?.user?.role === "ADMIN" ? !e.hidden : !!session?.user && e.createdById === session.user.id && reviews.length === 0
        }
        canRemoveOrganizer={session?.user?.role === "ADMIN" && !!o}
      />

      {/* Réputation de l'organisateur */}
      {!o ? (
        <section className="card border-dashed p-4">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Organisé par</p>
          <p className="mt-1 font-semibold text-slate-700">Organisateur non renseigné</p>
          <p className="mt-1 text-sm text-slate-500">
            Cette annonce provient d&apos;une source publique qui ne précise pas l&apos;association organisatrice.
          </p>
          <AssignOrganizerForm eventId={e.id} organizers={nearbyOrganizers} loggedIn={!!session?.user} />
        </section>
      ) : (
      <section className={`card p-4 ${isWarning(o.ratingAvg, o.reviewCount) ? "ring-2 ring-red-300" : ""}`}>
        <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Organisé par</p>
        <div className="mt-1 flex items-start justify-between gap-3">
          <div>
            <Link href={`/organisateurs/${o.slug}`} className="text-lg font-bold text-slate-900 hover:text-brand-700">
              {o.name}
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Stars value={o.ratingAvg} />
              <TrustBadge avg={o.ratingAvg} count={o.reviewCount} />
            </div>
          </div>
          <RatingPill avg={o.ratingAvg} count={o.reviewCount} size="lg" />
        </div>
        <Link href={`/organisateurs/${o.slug}#avis`} className="mt-3 inline-block text-sm font-semibold text-brand-700">
          {o.reviewCount > 1 ? `Lire les ${o.reviewCount} avis des joueurs` : "Voir les avis de cet organisateur"} →
        </Link>
      </section>
      )}

      <section id="avis-loto">
        <SectionTitle>Avis sur ce loto ({reviews.length})</SectionTitle>
        {reviews.length ? (
          <div className="grid grid-cols-1 gap-3">
            {reviews.map((r) => (
              <ReviewCard
                key={r.id}
                review={r}
                viewerId={session?.user?.id ?? null}
                canReply={session?.user?.role === "ADMIN"}
              />
            ))}
          </div>
        ) : (
          <p className="card p-4 text-sm text-slate-500">
            {past ? "Personne n'a encore noté ce loto." : "Les avis pourront être publiés à partir du jour du loto."}
          </p>
        )}
      </section>

      {e.lat != null && e.lng != null && (
        <MapView
          className="h-72"
          locate={false}
          zoom={14}
          points={[
            {
              id: e.id,
              kind: "event",
              lat: e.lat,
              lng: e.lng,
              title: e.title,
              subtitle: formatDateLong(e.startsAt),
              place: `${e.venue}, ${e.city}`,
              href: `/lotos/${e.id}`,
              organizerName: o?.name ?? "Organisateur non renseigné",
              organizerHref: o ? `/organisateurs/${o.slug}` : `/lotos/${e.id}`,
              ratingAvg: o?.ratingAvg ?? null,
              reviewCount: o?.reviewCount ?? 0,
            },
          ]}
        />
      )}
    </div>
  );
}

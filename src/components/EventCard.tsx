import Link from "next/link";
import { Clock, DoorOpen, Gift, MapPin, Navigation, Ticket } from "lucide-react";
import { RatingPill, SourceBadge, TrustBadge } from "@/components/ui";
import { datePill, formatHHMM, formatTime, relativeDays } from "@/lib/format";
import type { UpcomingEvent } from "@/lib/queries";

export function EventCard({ event }: { event: UpcomingEvent }) {
  const d = datePill(event.startsAt);
  const soon = relativeDays(event.startsAt);
  const o = event.organizer;

  return (
    <article className="event-card card relative flex gap-3 p-3 transition hover:border-brand-200 hover:shadow-md sm:gap-4 sm:p-4">
      {/* Pastille calendrier */}
      <div className="event-date flex w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-brand-50 py-2 text-brand-800">
        <span className="text-[11px] font-semibold uppercase">{d.weekday}</span>
        <span className="text-2xl leading-none font-extrabold">{d.day}</span>
        <span className="text-xs font-medium">{d.month}</span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {soon && (
            <span className="event-soon rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 uppercase">
              {soon}
            </span>
          )}
          {o && <TrustBadge avg={o.ratingAvg} count={o.reviewCount} compact />}
          {event.source !== "community" && <SourceBadge source={event.source} />}
        </div>

        <h3 className="mt-1 line-clamp-2 font-bold text-slate-900">
          <Link href={`/lotos/${event.id}`} className="after:absolute after:inset-0">
            {event.title}
          </Link>
        </h3>

        <div className="mt-0.5 flex items-center gap-2 text-sm">
          {o ? (
            <>
              <Link
                href={`/organisateurs/${o.slug}`}
                className="relative z-10 truncate font-medium text-brand-700 hover:underline"
              >
                {o.name}
              </Link>
              <RatingPill avg={o.ratingAvg} count={o.reviewCount} size="sm" />
            </>
          ) : (
            <span className="text-slate-500 italic">Organisateur non renseigné</span>
          )}
        </div>

        <ul className="mt-2 grid gap-1 text-sm text-slate-600">
          <li className="flex items-center gap-1.5">
            <Clock size={14} className="shrink-0 text-slate-400" />
            {event.timeConfirmed ? `Début ${formatTime(event.startsAt)}` : "Horaire à confirmer"}
            {event.doorsOpen && (
              <span className="flex items-center gap-1 text-slate-500">
                · <DoorOpen size={14} className="text-slate-400" /> portes {formatHHMM(event.doorsOpen)}
              </span>
            )}
          </li>
          <li className="flex items-center gap-1.5">
            <MapPin size={14} className="shrink-0 text-slate-400" />
            <span className="truncate">
              {event.venue} — {event.city}
            </span>
            {event.distance != null && (
              <span className="flex shrink-0 items-center gap-0.5 text-xs font-semibold text-slate-500">
                <Navigation size={11} /> {Math.round(event.distance)} km
              </span>
            )}
          </li>
          {event.cardPrice && (
            <li className="flex items-center gap-1.5">
              <Ticket size={14} className="shrink-0 text-slate-400" />
              <span className="truncate">{event.cardPrice}</span>
            </li>
          )}
          {event.prizes && (
            <li className="flex items-start gap-1.5">
              <Gift size={14} className="mt-0.5 shrink-0 text-slate-400" />
              <span className="line-clamp-2 font-medium text-slate-800">{event.prizes}</span>
            </li>
          )}
        </ul>
      </div>
    </article>
  );
}

import Link from "next/link";
import { CalendarDays, MapPin, MessageSquare, Navigation } from "lucide-react";
import { RatingPill, Stars, TrustBadge } from "@/components/ui";
import { formatDateLong } from "@/lib/format";
import { ORGANIZER_KINDS, type OrganizerKind, reputation, REPUTATION_STYLES } from "@/lib/ratings";
import type { OrganizerRow } from "@/lib/queries";

export function OrganizerCard({ organizer: o }: { organizer: OrganizerRow }) {
  const rep = reputation(o.ratingAvg, o.reviewCount);
  return (
    <article
      className="card relative overflow-hidden p-4 transition hover:border-brand-200 hover:shadow-md"
      style={{ borderLeft: `5px solid ${REPUTATION_STYLES[rep].hex}` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">{ORGANIZER_KINDS[o.kind as OrganizerKind] ?? "Organisateur"}</p>
          <h3 className="font-bold text-slate-900">
            <Link href={`/organisateurs/${o.slug}`} className="after:absolute after:inset-0">
              {o.name}
            </Link>
          </h3>
          <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-600">
            <MapPin size={14} className="shrink-0 text-slate-400" />
            <span className="truncate">
              {o.city} ({o.postalCode}){o.usualVenue ? ` · ${o.usualVenue}` : ""}
            </span>
            {o.distance != null && (
              <span className="flex shrink-0 items-center gap-0.5 text-xs font-semibold text-slate-500">
                <Navigation size={11} /> {Math.round(o.distance)} km
              </span>
            )}
          </p>
        </div>
        <RatingPill avg={o.ratingAvg} count={o.reviewCount} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-slate-600">
        <Stars value={o.ratingAvg} />
        <span className="flex items-center gap-1">
          <MessageSquare size={14} className="text-slate-400" />
          {o.reviewCount} avis
        </span>
        <TrustBadge avg={o.ratingAvg} count={o.reviewCount} />
      </div>

      {o.nextEvent && (
        <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-brand-50 px-2.5 py-1.5 text-sm text-brand-800">
          <CalendarDays size={14} />
          Prochain loto : <strong className="font-semibold">{formatDateLong(o.nextEvent.startsAt)}</strong>
          {o.upcomingCount > 1 && <span className="text-brand-600">(+{o.upcomingCount - 1})</span>}
        </p>
      )}
    </article>
  );
}

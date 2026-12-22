import Link from "next/link";
import { replyToReviewAction } from "@/actions/moderation";
import { ReviewActions } from "@/components/ReviewActions";
import { Stars, VerdictBadge } from "@/components/ui";
import { formatDateShort, timeAgo } from "@/lib/format";
import { CRITERIA, formatRating, reputation, REPUTATION_STYLES } from "@/lib/ratings";

type ReviewLike = {
  id: string;
  organisation: number;
  ambiance: number;
  lotsValue: number;
  welcome: number;
  comfort: number;
  overall: number;
  badge: string;
  comment: string | null;
  eventDate: Date;
  createdAt: Date;
  userId: string;
  user: { name: string };
  orgReply?: string | null;
  orgReplyAt?: Date | null;
  organizer?: { slug: string; name: string; city: string };
};

export function ReviewCard({
  review: r,
  showOrganizer = false,
  detailed = true,
  viewerId,
  canReply = false,
}: {
  /** Administrateur : peut publier la réponse de l'organisateur. */
  canReply?: boolean;
  review: ReviewLike;
  showOrganizer?: boolean;
  detailed?: boolean;
  /** Utilisateur connecté (null = visiteur) ; undefined = pas de boutons Signaler / Supprimer. */
  viewerId?: string | null;
}) {
  const color = REPUTATION_STYLES[reputation(r.overall, 1)].hex;
  return (
    <article className="card p-4">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {showOrganizer && r.organizer && (
            <Link href={`/organisateurs/${r.organizer.slug}`} className="block truncate font-bold text-slate-900 hover:text-brand-700">
              {r.organizer.name} <span className="font-normal text-slate-500">· {r.organizer.city}</span>
            </Link>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Stars value={r.overall} />
            <span className="text-sm font-bold" style={{ color }}>
              {formatRating(r.overall)}/5
            </span>
            <VerdictBadge badge={r.badge} />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            <span className="font-medium text-slate-700">{r.user.name}</span> · loto du {formatDateShort(r.eventDate)} ·{" "}
            {timeAgo(r.createdAt)}
          </p>
        </div>
      </header>

      {r.comment && <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-slate-700">{r.comment}</p>}

      {detailed && (
        <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2">
          {CRITERIA.map((c) => {
            const v = r[c.key];
            return (
              <div key={c.key} className="flex items-center justify-between gap-2">
                <dt className="text-slate-500">{c.label}</dt>
                <dd className="flex items-center gap-1">
                  <Stars value={v} size={12} />
                </dd>
              </div>
            );
          })}
        </dl>
      )}
      {r.orgReply && (
        <div className="mt-3 rounded-xl bg-brand-50 p-3 text-sm text-slate-700">
          <p className="text-xs font-bold text-brand-800">
            Réponse de l&apos;organisateur{r.orgReplyAt && <> · {formatDateShort(r.orgReplyAt)}</>}
          </p>
          <p className="mt-1 whitespace-pre-line">{r.orgReply}</p>
        </div>
      )}
      {canReply && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-xs font-medium text-brand-700">
            {r.orgReply ? "Modifier la réponse de l'organisateur" : "Publier la réponse de l'organisateur"}
          </summary>
          <form action={replyToReviewAction} className="mt-2 space-y-2">
            <input type="hidden" name="reviewId" value={r.id} />
            <textarea name="reply" rows={3} maxLength={2000} defaultValue={r.orgReply ?? ""} className="input text-sm" />
            <p className="text-xs text-slate-500">Laissez vide pour retirer la réponse.</p>
            <button type="submit" className="btn-primary px-3! py-1.5! text-xs">
              Enregistrer
            </button>
          </form>
        </details>
      )}
      {viewerId !== undefined && <ReviewActions reviewId={r.id} isOwner={viewerId === r.userId} loggedIn={!!viewerId} />}
    </article>
  );
}

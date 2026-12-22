"use client";

import { useState } from "react";
import Link from "next/link";
import { parisToday } from "@/lib/time";
import { createReviewAction, updateReviewAction, type FormState } from "@/actions/reviews";
import { BADGES, type BadgeKey, CRITERIA, type CriterionKey, formatRating } from "@/lib/ratings";
import type { OrganizerOption } from "@/lib/queries";
import { FieldError, FormError, SubmitButton, useFormAction } from "./fields";
import { OrganizerPicker } from "./OrganizerPicker";
import { StarInput } from "./StarInput";

function suggestedBadge(avg: number): BadgeKey {
  if (avg >= 3.75) return "A_REFAIRE";
  if (avg >= 2.5) return "MITIGE";
  return "A_EVITER";
}

export function ReviewForm({
  organizers,
  defaultOrganizerId,
  eventId,
  defaultEventDate,
  review,
}: {
  /** Avis existant : seuls les notes, le verdict et le commentaire sont modifiables. */
  review?: Record<CriterionKey, number> & { id: string; badge: string; comment: string | null };
  organizers: OrganizerOption[];
  defaultOrganizerId?: string;
  eventId?: string;
  defaultEventDate?: string;
}) {
  const { state, onSubmit, pending } = useFormAction<FormState>(review ? updateReviewAction : createReviewAction, undefined);
  const errors = state?.fieldErrors;

  const [scores, setScores] = useState<Record<CriterionKey, number>>({
    organisation: review?.organisation ?? 0,
    ambiance: review?.ambiance ?? 0,
    lotsValue: review?.lotsValue ?? 0,
    welcome: review?.welcome ?? 0,
    comfort: review?.comfort ?? 0,
  });
  const [badge, setBadge] = useState<BadgeKey | "">((review?.badge as BadgeKey) ?? "");

  const filled = Object.values(scores).filter(Boolean);
  const avg = filled.length === 5 ? filled.reduce((a, b) => a + b, 0) / 5 : null;
  const today = parisToday();

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <FormError message={state?.error} />
      {eventId && <input type="hidden" name="eventId" value={eventId} />}

      {review ? (
        <input type="hidden" name="reviewId" value={review.id} />
      ) : (
      <>
      <section>
        <h2 className="mb-2 text-base font-bold">1. Quel organisateur ?</h2>
        <OrganizerPicker organizers={organizers} defaultId={defaultOrganizerId} errors={errors} />
      </section>

      <section>
        <h2 className="mb-2 text-base font-bold">2. Date du loto</h2>
        <input type="date" name="eventDate" max={today} defaultValue={defaultEventDate} className="input max-w-56" required />
        <FieldError errors={errors?.eventDate} />
      </section>
      </>
      )}

      <section>
        <div className="mb-2 flex items-end justify-between">
          <h2 className="text-base font-bold">{review ? "Vos notes" : "3. Vos notes"}</h2>
          {avg != null && (
            <span className="rounded-full bg-brand-600 px-2.5 py-0.5 text-sm font-bold text-white">
              Moyenne : {formatRating(avg)}/5
            </span>
          )}
        </div>
        <div className="grid gap-2">
          {CRITERIA.map((c) => (
            <StarInput
              key={c.key}
              name={c.key}
              label={c.label}
              hint={c.hint}
              value={scores[c.key]}
              onChange={(v) => setScores((s) => ({ ...s, [c.key]: v }))}
              error={errors?.[c.key]}
            />
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-base font-bold">{review ? "Verdict rapide" : "4. Verdict rapide"}</h2>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(BADGES) as BadgeKey[]).map((k) => {
            const b = BADGES[k];
            const checked = badge === k;
            const suggested = !badge && avg != null && suggestedBadge(avg) === k;
            return (
              <label
                key={k}
                className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl p-3 text-center text-sm font-semibold ring-2 transition ${
                  checked ? `${b.className} ring-current` : "bg-white text-slate-700 ring-slate-200 hover:ring-slate-300"
                } ${suggested ? "outline-2 outline-offset-2 outline-brand-300 outline-dashed" : ""}`}
              >
                <input
                  type="radio"
                  name="badge"
                  value={k}
                  checked={checked}
                  onChange={() => setBadge(k)}
                  className="sr-only"
                />
                <span className="text-2xl" aria-hidden>
                  {b.emoji}
                </span>
                {b.label}
                {suggested && <span className="text-[10px] font-medium text-brand-600">suggéré</span>}
              </label>
            );
          })}
        </div>
        <FieldError errors={errors?.badge} />
      </section>

      <section>
        <h2 className="mb-2 text-base font-bold">{review ? "Votre commentaire" : "5. Votre commentaire"}</h2>
        <textarea
          name="comment"
          rows={5}
          defaultValue={review?.comment ?? ""}
          maxLength={2000}
          className="input"
          placeholder="Racontez votre après-midi : rythme du tirage, sono, lots, buvette, parking…"
        />
        <FieldError errors={errors?.comment} />
      </section>

      <p className="text-xs text-slate-500">
        En publiant, vous certifiez avoir participé à ce loto et acceptez la{" "}
        <Link href="/charte-des-avis" target="_blank" className="font-semibold text-brand-700 underline">
          charte des avis
        </Link>
        . Votre avis sera publié avec votre pseudo.
      </p>
      <SubmitButton pending={pending}>{review ? "Enregistrer les modifications" : "Publier mon avis"}</SubmitButton>
    </form>
  );
}

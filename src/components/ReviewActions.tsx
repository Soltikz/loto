"use client";

import { useState } from "react";
import Link from "next/link";
import { Flag, Loader2, Trash2 } from "lucide-react";
import { deleteOwnReviewAction, reportReviewAction, type ReportState } from "@/actions/moderation";
import { REPORT_REASONS } from "@/lib/moderation";
import { useFormAction } from "@/components/forms/fields";

/** « Signaler » pour les autres joueurs, « Supprimer mon avis » pour l'auteur. */
export function ReviewActions({ reviewId, isOwner, loggedIn }: { reviewId: string; isOwner: boolean; loggedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const { state, onSubmit, pending } = useFormAction<ReportState>(reportReviewAction, undefined);
  const [deleting, setDeleting] = useState(false);

  if (isOwner) {
    return (
      <form
        action={deleteOwnReviewAction}
        onSubmit={(e) => {
          if (!confirm("Supprimer définitivement votre avis ?")) e.preventDefault();
          else setDeleting(true);
        }}
        className="mt-3 flex justify-end gap-4"
      >
        <Link href={`/avis/${reviewId}/modifier`} className="text-xs font-medium text-slate-500 hover:text-brand-700">
          Modifier
        </Link>
        <input type="hidden" name="reviewId" value={reviewId} />
        <button type="submit" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-700">
          {deleting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />} Supprimer mon avis
        </button>
      </form>
    );
  }

  if (state?.ok) {
    return <p className="mt-3 text-right text-xs font-medium text-emerald-700">Merci, votre signalement a été transmis à la modération.</p>;
  }

  if (!open) {
    return (
      <div className="mt-3 flex justify-end">
        {loggedIn ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-red-700"
          >
            <Flag size={13} /> Signaler
          </button>
        ) : (
          <Link href="/connexion" className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-red-700">
            <Flag size={13} /> Signaler
          </Link>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
      <input type="hidden" name="reviewId" value={reviewId} />
      <p className="text-sm font-semibold text-slate-800">Pourquoi signalez-vous cet avis ?</p>
      <div className="grid gap-1">
        {Object.entries(REPORT_REASONS).map(([k, label]) => (
          <label key={k} className="flex items-center gap-2 text-sm text-slate-700">
            <input type="radio" name="reason" value={k} required /> {label}
          </label>
        ))}
      </div>
      <textarea name="details" rows={2} maxLength={500} className="input text-sm" placeholder="Précisions (facultatif)" />
      {state?.error && <p className="text-xs font-medium text-red-600">{state.error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => setOpen(false)} className="btn-secondary px-3! py-1.5! text-xs">
          Annuler
        </button>
        <button type="submit" disabled={pending} className="btn-primary px-3! py-1.5! text-xs">
          {pending && <Loader2 size={13} className="animate-spin" />} Envoyer le signalement
        </button>
      </div>
    </form>
  );
}

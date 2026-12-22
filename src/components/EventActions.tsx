"use client";

import { useState } from "react";
import Link from "next/link";
import { Flag, Loader2, Pencil, Trash2, UserMinus } from "lucide-react";
import { deleteEventAction, removeOrganizerAction } from "@/actions/events";
import { reportEventAction, type ReportState } from "@/actions/moderation";
import { useFormAction } from "@/components/forms/fields";
import { EVENT_REPORT_REASONS } from "@/lib/moderation";

const link = "inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-700";

/** Signaler l'annonce ; la modifier ou la supprimer quand on en a le droit. */
export function EventActions({
  eventId,
  loggedIn,
  canEdit,
  canDelete,
  canRemoveOrganizer,
}: {
  eventId: string;
  loggedIn: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canRemoveOrganizer: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { state, onSubmit, pending } = useFormAction<ReportState>(reportEventAction, undefined);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap justify-end gap-4">
        {canEdit && (
          <Link href={`/lotos/${eventId}/modifier`} className={link}>
            <Pencil size={13} /> Modifier
          </Link>
        )}
        {canDelete && (
          <form
            action={deleteEventAction}
            onSubmit={(e) => {
              if (!confirm("Retirer cette annonce du site ?")) e.preventDefault();
            }}
          >
            <input type="hidden" name="eventId" value={eventId} />
            <button type="submit" className={link}>
              <Trash2 size={13} /> Supprimer l&apos;annonce
            </button>
          </form>
        )}
        {canRemoveOrganizer && (
          <form action={removeOrganizerAction}>
            <input type="hidden" name="eventId" value={eventId} />
            <button type="submit" className={link}>
              <UserMinus size={13} /> Retirer l&apos;organisateur
            </button>
          </form>
        )}
        {loggedIn ? (
          <button type="button" onClick={() => setOpen(!open)} className={link}>
            <Flag size={13} /> Signaler l&apos;annonce
          </button>
        ) : (
          <Link href="/connexion" className={link}>
            <Flag size={13} /> Signaler l&apos;annonce
          </Link>
        )}
      </div>
      {state?.ok ? (
        <p className="text-right text-xs font-medium text-emerald-700">Merci, votre signalement a été transmis à la modération.</p>
      ) : (
        open && (
          <form onSubmit={onSubmit} className="space-y-2 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
            <input type="hidden" name="eventId" value={eventId} />
            <p className="text-sm font-semibold text-slate-800">Quel est le problème ?</p>
            <div className="grid grid-cols-1 gap-1">
              {Object.entries(EVENT_REPORT_REASONS).map(([k, label]) => (
                <label key={k} className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="radio" name="reason" value={k} required /> {label}
                </label>
              ))}
            </div>
            <textarea name="details" rows={2} maxLength={500} className="input text-sm" placeholder="Précisions (facultatif)" />
            {state?.error && <p className="text-xs font-medium text-red-600">{state.error}</p>}
            <div className="flex justify-end">
              <button type="submit" disabled={pending} className="btn-primary px-3! py-1.5! text-xs">
                {pending && <Loader2 size={13} className="animate-spin" />} Envoyer le signalement
              </button>
            </div>
          </form>
        )
      )}
    </div>
  );
}

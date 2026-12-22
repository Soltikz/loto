"use client";

import { useState } from "react";
import Link from "next/link";
import { UserPlus } from "lucide-react";
import { assignOrganizerAction, type FormState } from "@/actions/events";
import type { OrganizerOption } from "@/lib/queries";
import { FormError, SubmitButton, useFormAction } from "./fields";
import { OrganizerPicker } from "./OrganizerPicker";

/** « Vous savez qui organise ce loto ? » pour les lotos importés sans organisateur. */
export function AssignOrganizerForm({
  eventId,
  organizers,
  loggedIn,
}: {
  eventId: string;
  organizers: OrganizerOption[];
  loggedIn: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { state, onSubmit, pending } = useFormAction<FormState>(assignOrganizerAction, undefined);

  if (!loggedIn) {
    return (
      <p className="mt-3 text-sm">
        <Link href={`/connexion?callbackUrl=/lotos/${eventId}`} className="font-semibold text-brand-700">
          Connectez-vous
        </Link>{" "}
        pour indiquer qui organise ce loto.
      </p>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-secondary mt-3 py-2! text-sm">
        <UserPlus size={16} /> Je sais qui organise ce loto
      </button>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 space-y-3">
      <FormError message={state?.error} />
      <input type="hidden" name="eventId" value={eventId} />
      <OrganizerPicker organizers={organizers} errors={state?.fieldErrors} />
      <SubmitButton pending={pending}>Rattacher cet organisateur</SubmitButton>
    </form>
  );
}

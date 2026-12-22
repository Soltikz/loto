"use client";

import { useState } from "react";
import { parisToday } from "@/lib/time";
import { MapPinned } from "lucide-react";
import { createEventAction, updateEventAction, type FormState } from "@/actions/events";
import type { OrganizerOption } from "@/lib/queries";
import { AddressAutocomplete } from "./AddressAutocomplete";
import { FieldError, FormError, SubmitButton, useFormAction } from "./fields";
import { OrganizerPicker } from "./OrganizerPicker";

export type EventDefaults = {
  id: string;
  title: string;
  date: string;
  startTime: string;
  doorsOpen: string;
  venue: string;
  address: string;
  city: string;
  postalCode: string;
  lat: number | null;
  lng: number | null;
  cardPrice: string;
  prizes: string;
  info: string;
};

export function EventForm({
  organizers,
  defaultOrganizerId,
  event,
}: {
  organizers: OrganizerOption[];
  defaultOrganizerId?: string;
  /** Annonce existante à corriger (l'organisateur ne change pas). */
  event?: EventDefaults;
}) {
  const { state, onSubmit, pending } = useFormAction<FormState>(event ? updateEventAction : createEventAction, undefined);
  const errors = state?.fieldErrors;

  const initial = organizers.find((o) => o.id === defaultOrganizerId);
  const [venue, setVenue] = useState(event?.venue ?? initial?.usualVenue ?? "");
  const [address, setAddress] = useState(event?.address ?? initial?.address ?? "");
  const [city, setCity] = useState(event?.city ?? initial?.city ?? "");
  const [postalCode, setPostalCode] = useState(event?.postalCode ?? initial?.postalCode ?? "");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    event?.lat != null && event.lng != null ? { lat: event.lat, lng: event.lng } : null,
  );

  const today = parisToday();

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <FormError message={state?.error} />

      {event ? (
        <input type="hidden" name="eventId" value={event.id} />
      ) : (
      <section>
        <h2 className="mb-2 text-base font-bold">1. Organisateur</h2>
        <OrganizerPicker
          organizers={organizers}
          defaultId={defaultOrganizerId}
          errors={errors}
          onSelect={(o) => {
            // Pré-remplit la salle habituelle de l'organisateur choisi.
            if (!o) return;
            setVenue((v) => v || o.usualVenue || "");
            setAddress((v) => v || o.address || "");
            setCity((v) => v || o.city);
            setPostalCode((v) => v || o.postalCode);
          }}
        />
      </section>
      )}

      <section className="grid gap-3 sm:grid-cols-3">
        <h2 className="text-base font-bold sm:col-span-3">2. Date & horaires</h2>
        <label>
          <span className="label">Date *</span>
          <input type="date" name="date" min={today} defaultValue={event?.date} className="input" required />
          <FieldError errors={errors?.date} />
        </label>
        <label>
          <span className="label">Ouverture des portes</span>
          <input type="time" name="doorsOpen" className="input" defaultValue={event ? event.doorsOpen : "13:00"} />
          <FieldError errors={errors?.doorsOpen} />
        </label>
        <label>
          <span className="label">Début des parties *</span>
          <input type="time" name="startTime" className="input" defaultValue={event?.startTime ?? "14:30"} required />
          <FieldError errors={errors?.startTime} />
        </label>
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        <h2 className="text-base font-bold sm:col-span-2">3. Lieu</h2>
        <label className="sm:col-span-2">
          <span className="label">Nom de la salle *</span>
          <input
            name="venue"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            className="input"
            placeholder="ex : Salle polyvalente, Espace Culturel…"
            required
          />
          <FieldError errors={errors?.venue} />
        </label>
        <label className="sm:col-span-2">
          <span className="label">Adresse (suggestions automatiques)</span>
          <AddressAutocomplete
            name="address"
            value={address}
            onChange={(v) => {
              setAddress(v);
              setCoords(null);
            }}
            onSelect={(s) => {
              setAddress(s.type === "municipality" ? "" : s.name);
              setCity(s.city);
              setPostalCode(s.postalCode);
              setCoords({ lat: s.lat, lng: s.lng });
            }}
            placeholder="ex : 12 avenue des Lices, Hyères"
          />
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
            <MapPinned size={13} />
            {coords
              ? `Position trouvée (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`
              : "Sans sélection, l'adresse sera géolocalisée automatiquement à l'envoi."}
          </p>
        </label>
        <label>
          <span className="label">Ville *</span>
          <input name="city" value={city} onChange={(e) => setCity(e.target.value)} className="input" required />
          <FieldError errors={errors?.city} />
        </label>
        <label>
          <span className="label">Code postal *</span>
          <input
            name="postalCode"
            value={postalCode}
            onChange={(e) => setPostalCode(e.target.value)}
            className="input"
            inputMode="numeric"
            maxLength={5}
            required
          />
          <FieldError errors={errors?.postalCode} />
        </label>
        <input type="hidden" name="lat" value={coords?.lat ?? ""} />
        <input type="hidden" name="lng" value={coords?.lng ?? ""} />
      </section>

      <section className="grid grid-cols-1 gap-3">
        <h2 className="text-base font-bold">4. Tarifs & lots</h2>
        <label>
          <span className="label">Titre (facultatif)</span>
          <input name="title" defaultValue={event?.title} className="input" placeholder="ex : Super loto de Noël" maxLength={120} />
        </label>
        <label>
          <span className="label">Prix des cartons</span>
          <input name="cardPrice" defaultValue={event?.cardPrice} className="input" placeholder="ex : 3 € le carton · 15 € les 6 · 20 € la plaque de 8" />
        </label>
        <label>
          <span className="label">Gros lots annoncés</span>
          <textarea
            name="prizes"
            defaultValue={event?.prizes}
            rows={3}
            className="input"
            placeholder="ex : Téléviseur 55'', bon d'achat 500 €, robot cuisine, jambons…"
          />
        </label>
        <label>
          <span className="label">Infos pratiques</span>
          <textarea
            name="info"
            defaultValue={event?.info}
            rows={3}
            className="input"
            placeholder="Buvette, pâtisseries, parking, réservation conseillée, nombre de parties…"
          />
        </label>
      </section>

      <SubmitButton pending={pending}>{event ? "Enregistrer les modifications" : "Publier le loto"}</SubmitButton>
    </form>
  );
}

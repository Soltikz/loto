import { notFound } from "next/navigation";
import { EventForm } from "@/components/forms/EventForm";
import { parisDay } from "@/lib/format";
import { canEditEvent } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Modifier un loto", robots: { index: false } };

/** Heure « HH:MM » à Paris, au format attendu par un champ de saisie. */
const parisTime = (d: Date) =>
  new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).format(d);

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/lotos/${id}/modifier`);
  const e = await prisma.event.findUnique({ where: { id } });
  if (!e || !canEditEvent(e, user)) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-extrabold">Modifier le loto</h1>
      <EventForm
        organizers={[]}
        event={{
          id: e.id,
          title: e.title,
          date: parisDay(e.startsAt),
          startTime: parisTime(e.startsAt),
          doorsOpen: e.doorsOpen ?? "",
          venue: e.venue,
          address: e.address ?? "",
          city: e.city,
          postalCode: e.postalCode,
          lat: e.lat,
          lng: e.lng,
          cardPrice: e.cardPrice ?? "",
          prizes: e.prizes ?? "",
          info: e.info ?? "",
        }}
      />
    </div>
  );
}

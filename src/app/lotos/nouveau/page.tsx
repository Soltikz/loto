import { EventForm } from "@/components/forms/EventForm";
import { getOrganizerOptions } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Annoncer un loto" };

type Props = { searchParams: Promise<{ organisateur?: string }> };

export default async function NewEventPage({ searchParams }: Props) {
  const { organisateur } = await searchParams;
  await requireUser(`/lotos/nouveau${organisateur ? `?organisateur=${organisateur}` : ""}`);
  const organizers = await getOrganizerOptions();

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-extrabold">Annoncer un loto</h1>
      <p className="mt-1 mb-6 text-sm text-slate-600">
        Joueur ou organisateur, publiez une date à venir : elle apparaîtra immédiatement dans l&apos;agenda et sur la
        carte.
      </p>
      <EventForm organizers={organizers} defaultOrganizerId={organisateur} />
    </div>
  );
}

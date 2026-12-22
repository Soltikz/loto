import Link from "next/link";
import { ReviewForm } from "@/components/forms/ReviewForm";
import { getOrganizerOptions } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { parisToday } from "@/lib/time";

export const metadata = { title: "Ajouter un avis" };

type Props = { searchParams: Promise<{ organisateur?: string; evenement?: string; date?: string }> };

export default async function NewReviewPage({ searchParams }: Props) {
  const sp = await searchParams;
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]);
  await requireUser(`/avis/nouveau${qs.size ? `?${qs}` : ""}`);
  const organizers = await getOrganizerOptions();

  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) && sp.date <= parisToday() ? sp.date : undefined;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-extrabold">Noter un loto</h1>
      <p className="mt-1 mb-6 text-sm text-slate-600">
        Votre avis aide les autres joueurs à choisir leurs lotos. Soyez précis et honnête, en restant courtois envers les
        bénévoles.
      </p>
      {!sp.evenement && (
        <p className="mb-4 text-sm">
          <Link href="/lotos/passes" className="font-semibold text-brand-700">
            Choisir le loto dans la liste des lotos récents →
          </Link>
        </p>
      )}
      <ReviewForm
        organizers={organizers}
        defaultOrganizerId={sp.organisateur}
        eventId={sp.evenement}
        defaultEventDate={date}
      />
    </div>
  );
}

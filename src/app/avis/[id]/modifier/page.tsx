import { notFound } from "next/navigation";
import { ReviewForm } from "@/components/forms/ReviewForm";
import { formatDateShort } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Modifier mon avis", robots: { index: false } };

export default async function EditReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/avis/${id}/modifier`);
  const review = await prisma.review.findUnique({ where: { id }, include: { organizer: { select: { name: true } } } });
  if (!review || review.userId !== user.id) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-extrabold">Modifier mon avis</h1>
      <p className="mt-1 mb-6 text-sm text-slate-600">
        {review.organizer.name} · loto du {formatDateShort(review.eventDate)}
      </p>
      <ReviewForm organizers={[]} review={review} />
    </div>
  );
}

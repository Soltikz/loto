import { DeleteAccountForm, PseudoForm } from "@/components/forms/AccountForms";
import { ReviewCard } from "@/components/ReviewCard";
import { EmptyState, SectionTitle } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Mon compte", robots: { index: false } };

export default async function AccountPage() {
  const session = await requireUser("/compte");
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.id },
    include: {
      reviews: {
        orderBy: { createdAt: "desc" },
        include: { user: { select: { name: true } }, organizer: { select: { slug: true, name: true, city: true } } },
      },
    },
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Mon compte</h1>
        <p className="text-sm text-slate-600">{user.email}</p>
      </div>
      <section className="card p-4">
        <PseudoForm name={user.name} />
      </section>
      <section>
        <SectionTitle>Mes avis ({user.reviews.length})</SectionTitle>
        {user.reviews.length ? (
          <div className="grid grid-cols-1 gap-3">
            {user.reviews.map((r) => (
              <div key={r.id}>
                {r.hidden && <p className="mb-1 text-xs font-bold text-red-700">Masqué par la modération</p>}
                <ReviewCard review={r} showOrganizer viewerId={user.id} />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="Vous n'avez pas encore publié d'avis" />
        )}
      </section>
      <section className="card p-4 ring-1 ring-red-200">
        <h2 className="font-bold text-red-800">Supprimer mon compte</h2>
        <p className="mt-1 mb-3 text-sm text-slate-600">
          Vos avis seront effacés. Les lotos que vous avez annoncés restent en ligne, sans votre nom. Action irréversible.
        </p>
        <DeleteAccountForm />
      </section>
    </div>
  );
}

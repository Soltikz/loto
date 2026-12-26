import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

/** Bandeau affiché aux comptes dont l'email n'est pas encore confirmé. */
export async function VerifyEmailBanner() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { email: true, emailVerified: true },
  });
  if (!user || user.emailVerified) return null;

  return (
    <div className="verify-banner border-b border-amber-200 bg-amber-50">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-2.5 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
        <p>
          📧 <strong>Confirmez votre adresse email</strong> pour publier des avis et annoncer des lotos : saisissez le code
          envoyé à <strong>{user.email}</strong>.
        </p>
        <Link
          href="/confirmer-email"
          className="inline-flex shrink-0 items-center justify-center rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-white hover:bg-amber-600"
        >
          Saisir mon code
        </Link>
      </div>
    </div>
  );
}

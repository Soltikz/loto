import { redirect } from "next/navigation";
import { MailCheck } from "lucide-react";
import { auth } from "@/auth";
import { ConfirmCodeForm } from "@/components/forms/ConfirmCodeForm";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Confirmer mon email", robots: { index: false } };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ suite?: string }> };

export default async function ConfirmerEmailPage({ searchParams }: Props) {
  const { suite } = await searchParams;
  const next = suite?.startsWith("/") && !suite.startsWith("//") ? suite : "/";

  const session = await auth();
  if (!session?.user?.id) redirect(`/connexion?callbackUrl=${encodeURIComponent("/confirmer-email")}`);
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { email: true, emailVerified: true },
  });
  if (!user) redirect("/connexion");
  if (user.emailVerified) redirect(next);

  return (
    <div className="mx-auto max-w-sm pt-4">
      <div className="mb-6 flex flex-col items-center text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-brand-100 text-brand-700">
          <MailCheck size={28} />
        </span>
        <h1 className="mt-3 text-2xl font-extrabold">Confirmez votre email</h1>
        <p className="mt-1 text-sm text-slate-600">
          Nous avons envoyé un code à 6 chiffres à <strong className="text-slate-800">{user.email}</strong>.
          Saisissez-le ci-dessous pour activer votre compte.
        </p>
      </div>
      <div className="card p-5">
        <ConfirmCodeForm next={next} />
      </div>
      <p className="mt-4 text-center text-xs text-slate-500">
        Rien reçu ? Regardez dans les courriers indésirables, puis demandez un nouveau code.
      </p>
    </div>
  );
}

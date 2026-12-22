import Link from "next/link";
import { ResetPasswordForm } from "@/components/forms/AuthForms";

export const metadata = { title: "Nouveau mot de passe", robots: { index: false } };

type Props = { searchParams: Promise<{ jeton?: string }> };

export default async function ReinitialiserPage({ searchParams }: Props) {
  const { jeton } = await searchParams;
  return (
    <div className="mx-auto max-w-sm pt-4">
      <h1 className="text-2xl font-extrabold">Nouveau mot de passe</h1>
      {jeton ? (
        <div className="card mt-6 p-5">
          <ResetPasswordForm token={jeton} />
        </div>
      ) : (
        <p className="mt-4 text-sm text-slate-600">
          Lien incomplet.{" "}
          <Link href="/mot-de-passe-oublie" className="font-semibold text-brand-700">
            Faire une nouvelle demande
          </Link>
          .
        </p>
      )}
    </div>
  );
}

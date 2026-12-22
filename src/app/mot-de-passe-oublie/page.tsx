import Link from "next/link";
import { ForgotPasswordForm } from "@/components/forms/AuthForms";

export const metadata = { title: "Mot de passe oublié" };

export default function MotDePasseOubliePage() {
  return (
    <div className="mx-auto max-w-sm pt-4">
      <h1 className="text-2xl font-extrabold">Mot de passe oublié</h1>
      <p className="mt-1 mb-6 text-sm text-slate-600">
        Indiquez l&apos;email de votre compte : nous vous enverrons un lien pour choisir un nouveau mot de passe.
      </p>
      <div className="card p-5">
        <ForgotPasswordForm />
      </div>
      <p className="mt-4 text-sm">
        <Link href="/connexion" className="font-semibold text-brand-700">
          ← Retour à la connexion
        </Link>
      </p>
    </div>
  );
}

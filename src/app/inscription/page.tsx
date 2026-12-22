import { redirect } from "next/navigation";
import { auth, googleEnabled } from "@/auth";
import { RegisterForm } from "@/components/forms/AuthForms";
import { GoogleButton, OrSeparator } from "@/components/GoogleButton";

export const metadata = { title: "Créer un compte" };

type Props = { searchParams: Promise<{ callbackUrl?: string }> };

export default async function InscriptionPage({ searchParams }: Props) {
  const { callbackUrl } = await searchParams;
  const target = callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//") ? callbackUrl : "/";
  if ((await auth())?.user) redirect(target);

  return (
    <div className="mx-auto max-w-sm pt-4">
      <h1 className="text-2xl font-extrabold">Créer un compte</h1>
      <p className="mt-1 mb-6 text-sm text-slate-600">Gratuit, en 20 secondes. Votre email n&apos;est jamais affiché.</p>
      <div className="card p-5">
        {googleEnabled && (
          <>
            <GoogleButton callbackUrl={target} label="S'inscrire avec Google" />
            <p className="mt-2 text-center text-xs text-slate-500">
              Pas de code à saisir : votre adresse est déjà vérifiée par Google. Votre pseudo sera « Prénom N. ».
            </p>
            <OrSeparator />
          </>
        )}
        <RegisterForm callbackUrl={target} />
      </div>
    </div>
  );
}

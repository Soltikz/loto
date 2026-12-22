import { redirect } from "next/navigation";
import { auth, googleEnabled } from "@/auth";
import { LoginForm } from "@/components/forms/AuthForms";
import { FormError } from "@/components/forms/fields";
import { GoogleButton, OrSeparator } from "@/components/GoogleButton";

export const metadata = { title: "Connexion" };

type Props = { searchParams: Promise<{ callbackUrl?: string; error?: string }> };

/** Messages pour les erreurs renvoyées par Auth.js (?error=…). */
const AUTH_ERRORS: Record<string, string> = {
  AccessDenied: "Connexion Google refusée : votre adresse Google doit être vérifiée.",
  OAuthSignin: "Impossible de joindre Google pour le moment. Réessayez.",
  OAuthCallback: "La connexion avec Google a échoué. Réessayez.",
  OAuthCallbackError: "La connexion avec Google a échoué. Réessayez.",
  Configuration: "La connexion avec Google est mal configurée sur ce site.",
};

export default async function ConnexionPage({ searchParams }: Props) {
  const { callbackUrl, error } = await searchParams;
  const target = callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//") ? callbackUrl : "/";
  if ((await auth())?.user) redirect(target);
  const authError = error && error !== "CredentialsSignin" ? (AUTH_ERRORS[error] ?? "La connexion a échoué. Réessayez.") : undefined;

  return (
    <div className="mx-auto max-w-sm pt-4">
      <h1 className="text-2xl font-extrabold">Connexion</h1>
      <p className="mt-1 mb-6 text-sm text-slate-600">
        La consultation est libre. Un compte est nécessaire uniquement pour publier un avis ou annoncer un loto.
      </p>
      <div className="card p-5">
        {authError && (
          <div className="mb-4">
            <FormError message={authError} />
          </div>
        )}
        {googleEnabled && (
          <>
            <GoogleButton callbackUrl={target} />
            <OrSeparator />
          </>
        )}
        <LoginForm callbackUrl={target} />
      </div>
    </div>
  );
}

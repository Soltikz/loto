"use client";

import Link from "next/link";
import {
  loginAction,
  registerAction,
  requestPasswordResetAction,
  resetPasswordAction,
  type AuthState,
} from "@/actions/auth";
import { FieldError, FormError, FormSuccess, SubmitButton, useFormAction } from "./fields";
import { NewPasswordField } from "./NewPasswordField";

export function ForgotPasswordForm() {
  const { state, onSubmit, pending } = useFormAction<AuthState>(requestPasswordResetAction, undefined);
  if (state?.success) return <FormSuccess message={state.success} />;
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <FormError message={state?.error} />
      <label className="block">
        <span className="label">Email de votre compte</span>
        <input type="email" name="email" autoComplete="email" required className="input" />
        <FieldError errors={state?.fieldErrors?.email} />
      </label>
      <SubmitButton pending={pending}>Recevoir un lien</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const { state, onSubmit, pending } = useFormAction<AuthState>(resetPasswordAction, undefined);
  const e = state?.fieldErrors;
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <FormError message={state?.error} />
      <input type="hidden" name="token" value={token} />
      <NewPasswordField label="Nouveau mot de passe" errors={e?.password} />
      <label className="block">
        <span className="label">Confirmez le mot de passe</span>
        <input type="password" name="confirm" autoComplete="new-password" required minLength={8} className="input" />
        <FieldError errors={e?.confirm} />
      </label>
      <SubmitButton pending={pending}>Enregistrer et me connecter</SubmitButton>
      {state?.error && (
        <p className="text-sm">
          <Link href="/mot-de-passe-oublie" className="font-semibold text-brand-700">
            Faire une nouvelle demande
          </Link>
        </p>
      )}
    </form>
  );
}

export function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  const { state, onSubmit, pending } = useFormAction<AuthState>(loginAction, undefined);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <FormError message={state?.error} />
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <label className="block">
        <span className="label">Email</span>
        <input type="email" name="email" autoComplete="email" required className="input" />
      </label>
      <label className="block">
        <span className="label">Mot de passe</span>
        <input type="password" name="password" autoComplete="current-password" required className="input" />
      </label>
      <p className="-mt-2 text-right text-sm">
        <Link href="/mot-de-passe-oublie" className="font-medium text-brand-700 hover:underline">
          Mot de passe oublié ?
        </Link>
      </p>
      <SubmitButton pending={pending}>Se connecter</SubmitButton>
      <p className="text-sm text-slate-600">
        Pas encore de compte ?{" "}
        <Link href={`/inscription?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="font-semibold text-brand-700">
          Créer un compte
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ callbackUrl }: { callbackUrl: string }) {
  const { state, onSubmit, pending } = useFormAction<AuthState>(registerAction, undefined);
  const e = state?.fieldErrors;
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <FormError message={state?.error} />
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <label className="block">
        <span className="label">Pseudo (affiché sur vos avis)</span>
        <input name="name" autoComplete="nickname" required className="input" maxLength={40} />
        <FieldError errors={e?.name} />
      </label>
      <label className="block">
        <span className="label">Email</span>
        <input type="email" name="email" autoComplete="email" required className="input" />
        <FieldError errors={e?.email} />
      </label>
      <NewPasswordField label="Mot de passe" errors={e?.password} />
      <SubmitButton pending={pending}>Créer mon compte</SubmitButton>
      <p className="text-sm text-slate-600">
        Déjà inscrit ?{" "}
        <Link href={`/connexion?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="font-semibold text-brand-700">
          Se connecter
        </Link>
      </p>
    </form>
  );
}

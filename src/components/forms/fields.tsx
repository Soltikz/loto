"use client";

import { useActionState, useState, useTransition, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

export function FieldError({ errors }: { errors?: string[] }) {
  if (!errors?.length) return null;
  return <p className="mt-1 text-xs font-medium text-red-600">{errors[0]}</p>;
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">
      <AlertCircle size={18} className="mt-0.5 shrink-0" /> {message}
    </div>
  );
}

export function FormSuccess({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
      <CheckCircle2 size={18} className="mt-0.5 shrink-0" /> {message}
    </div>
  );
}

/** Bouton d'envoi qui se transforme en barre de progression le temps de la réponse. */
export function SubmitButton({ pending, disabled, children }: { pending: boolean; disabled?: boolean; children: React.ReactNode }) {
  const [avant, setAvant] = useState(pending);
  const [etat, setEtat] = useState<"envoi" | "fin" | undefined>(pending ? "envoi" : undefined);
  if (pending !== avant) {
    setAvant(pending);
    setEtat(pending ? "envoi" : "fin");
  }
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      aria-busy={pending}
      data-etat={etat}
      className="btn-primary relative w-full overflow-hidden py-3 text-base sm:w-auto"
    >
      {etat && <span aria-hidden className="jauge" onAnimationEnd={() => etat === "fin" && setEtat(undefined)} />}
      <span className="relative inline-flex items-center gap-2">
        {/* Sans animations, une icône fixe signale l'envoi en cours. */}
        {pending && <Loader2 size={18} className="hidden motion-reduce:block" />}
        {children}
      </span>
    </button>
  );
}

/**
 * useActionState sans la réinitialisation automatique du formulaire de React 19 :
 * en cas d'erreur de validation, l'utilisateur ne perd pas sa saisie.
 */
export function useFormAction<S>(action: (prev: Awaited<S>, fd: FormData) => Promise<S>, initial: Awaited<S>) {
  const [state, formAction, actionPending] = useActionState<S, FormData>(action, initial);
  const [transitionPending, startTransition] = useTransition();
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  };
  return { state, onSubmit, pending: actionPending || transitionPending };
}

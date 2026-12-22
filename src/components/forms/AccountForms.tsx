"use client";

import { deleteAccountAction, updatePseudoAction, type AccountState } from "@/actions/account";
import { FormError, FormSuccess, SubmitButton, useFormAction } from "./fields";

export function PseudoForm({ name }: { name: string }) {
  const { state, onSubmit, pending } = useFormAction<AccountState>(updatePseudoAction, undefined);
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <FormError message={state?.error} />
      <FormSuccess message={state?.success} />
      <label className="block">
        <span className="label">Pseudo affiché sur vos avis</span>
        <input name="name" defaultValue={name} minLength={2} maxLength={40} className="input max-w-72" required />
      </label>
      <SubmitButton pending={pending}>Enregistrer</SubmitButton>
    </form>
  );
}

export function DeleteAccountForm() {
  const { state, onSubmit, pending } = useFormAction<AccountState>(deleteAccountAction, undefined);
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <FormError message={state?.error} />
      <label className="block">
        <span className="label">Saisissez SUPPRIMER pour confirmer</span>
        <input name="confirmation" className="input max-w-72" autoComplete="off" required />
      </label>
      <SubmitButton pending={pending}>Supprimer définitivement mon compte</SubmitButton>
    </form>
  );
}

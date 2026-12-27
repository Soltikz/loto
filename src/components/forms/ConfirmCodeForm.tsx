"use client";

import { useState } from "react";
import { confirmEmailCodeAction, type CodeState } from "@/actions/auth";
import { ResendVerificationButton } from "@/components/ResendVerificationButton";
import { FormError, SubmitButton, useFormAction } from "./fields";

/** Saisie du code à 6 chiffres reçu par email. */
export function ConfirmCodeForm({ next }: { next: string }) {
  const { state, onSubmit, pending } = useFormAction<CodeState>(confirmEmailCodeAction, undefined);
  const [code, setCode] = useState("");

  return (
    <div className="space-y-4">
      <form onSubmit={onSubmit} className="space-y-4">
        <FormError message={state?.error} />
        <input type="hidden" name="suite" value={next} />
        <label className="block">
          <span className="label">Code de confirmation</span>
          <input
            name="code"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            required
            autoFocus
            placeholder="••••••"
            aria-describedby="code-aide"
            className="input text-center font-mono text-3xl tracking-[0.5em]"
          />
          <span id="code-aide" className="mt-1 block text-xs text-slate-500">
            6 chiffres, valable 15 minutes.
          </span>
        </label>
        <SubmitButton pending={pending} disabled={code.length !== 6}>Confirmer mon email</SubmitButton>
      </form>
      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-4 text-sm">
        <span className="text-slate-600">Code expiré ou perdu ?</span>
        <ResendVerificationButton label="Recevoir un nouveau code" />
      </div>
    </div>
  );
}

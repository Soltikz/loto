"use client";

import { useActionState } from "react";
import { Loader2, Send } from "lucide-react";
import { resendVerificationAction, type ResendState } from "@/actions/auth";

export function ResendVerificationButton({ label = "Renvoyer le code" }: { label?: string }) {
  const [state, action, pending] = useActionState<ResendState>(resendVerificationAction, undefined);
  if (state?.ok) return <span className="shrink-0 font-semibold text-emerald-700">Nouveau code envoyé ✓</span>;
  return (
    <form action={action} className="flex shrink-0 flex-col items-end gap-1">
      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-3 py-1.5 font-semibold text-amber-900 ring-1 ring-amber-300 hover:bg-amber-200 disabled:opacity-60"
      >
        {pending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} {label}
      </button>
      {state?.error && <span className="max-w-64 text-right text-xs text-red-700">{state.error}</span>}
    </form>
  );
}

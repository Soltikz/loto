"use client";

import { useState } from "react";
import { Check, Eye, EyeOff, X } from "lucide-react";
import { FieldError } from "./fields";

/** Doit rester identique à la règle du serveur (src/actions/auth.ts). */
const RULES = [
  { label: "8 caractères minimum", test: (p: string) => p.length >= 8 },
  { label: "au moins un caractère spécial (! ? @ # $ % & * …)", test: (p: string) => /[^\p{L}\p{N}\s]/u.test(p) },
];

/** Champ « nouveau mot de passe » avec vérification des règles en direct. */
export function NewPasswordField({ label, errors }: { label: string; errors?: string[] }) {
  const [value, setValue] = useState("");
  const [visible, setVisible] = useState(false);
  return (
    <label className="block">
      <span className="label">{label}</span>
      <span className="relative block">
        <input
          type={visible ? "text" : "password"}
          name="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-describedby="regles-mdp"
          className="input pr-11"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:text-slate-700"
          aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </span>
      <ul id="regles-mdp" className="mt-2 space-y-1 text-xs">
        {RULES.map((r) => {
          const ok = r.test(value);
          return (
            <li key={r.label} className={`flex items-center gap-1.5 ${ok ? "text-emerald-700" : "text-slate-500"}`}>
              {ok ? <Check size={14} /> : <X size={14} className="text-slate-400" />} {r.label}
            </li>
          );
        })}
      </ul>
      <FieldError errors={errors} />
    </label>
  );
}

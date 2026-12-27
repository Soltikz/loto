"use client";

import { useState } from "react";
import { Star } from "lucide-react";

const LABELS = ["", "Très mauvais", "Mauvais", "Correct", "Bien", "Excellent"];

export function StarInput({
  name,
  label,
  hint,
  value,
  onChange,
  error,
}: {
  name: string;
  label: string;
  hint?: string;
  value: number;
  onChange: (v: number) => void;
  error?: string[];
}) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  // Compte les clics : les étoiles ne rebondissent qu'après un choix, pas à l'affichage.
  const [choix, setChoix] = useState(0);
  return (
    <fieldset className="rounded-xl border border-slate-200 bg-white p-3">
      <legend className="sr-only">{label}</legend>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-800">{label}</p>
          {hint && <p className="text-xs text-slate-500">{hint}</p>}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  onChange(n);
                  setChoix(choix + 1);
                }}
                onMouseEnter={() => setHover(n)}
                className="p-0.5 transition active:scale-90"
                aria-label={`${n} étoile${n > 1 ? "s" : ""}`}
                aria-pressed={value === n}
              >
                <span
                  key={choix}
                  className={`block ${choix && n <= value ? "rebond" : ""}`}
                  style={{ animationDelay: `${(n - 1) * 40}ms` }}
                >
                  <Star
                    size={30}
                    strokeWidth={1.5}
                    className={n <= shown ? "text-amber-400" : "text-slate-300"}
                    fill={n <= shown ? "currentColor" : "none"}
                  />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-1 h-4 text-right text-xs font-medium text-slate-500">{LABELS[shown]}</p>
      <input type="hidden" name={name} value={value || ""} />
      {error?.length ? <p className="text-xs font-medium text-red-600">{error[0]}</p> : null}
    </fieldset>
  );
}

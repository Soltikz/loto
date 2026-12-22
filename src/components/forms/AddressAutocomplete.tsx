"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Loader2, MapPin } from "lucide-react";

export type AddressSuggestion = {
  label: string;
  name: string;
  city: string;
  postalCode: string;
  lat: number;
  lng: number;
  type: string;
};

type Feature = {
  geometry: { coordinates: [number, number] };
  properties: { label: string; name: string; city: string; postcode: string; type: string };
};

/**
 * Champ avec suggestions de l'API Adresse (api-adresse.data.gouv.fr),
 * appelée directement depuis le navigateur (CORS autorisé, sans clé).
 */
export function AddressAutocomplete({
  name,
  value,
  onChange,
  onSelect,
  placeholder,
  type,
  className = "input",
  required,
  id,
}: {
  name: string;
  value: string;
  onChange: (v: string) => void;
  onSelect: (s: AddressSuggestion) => void;
  placeholder?: string;
  type?: "municipality" | "housenumber" | "street";
  className?: string;
  required?: boolean;
  id?: string;
}) {
  const [items, setItems] = useState<AddressSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const skipNext = useRef(false);
  const listId = useId();

  useEffect(() => {
    if (skipNext.current) {
      skipNext.current = false;
      return;
    }
    const q = value.trim();
    if (q.length < 3) {
      setItems([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ q, limit: "6", autocomplete: "1" });
        if (type) params.set("type", type);
        const res = await fetch(`https://api-adresse.data.gouv.fr/search/?${params}`, { signal: ctrl.signal });
        const data = (await res.json()) as { features: Feature[] };
        setItems(
          data.features.map((f) => ({
            label: f.properties.label,
            name: f.properties.name,
            city: f.properties.city,
            postalCode: f.properties.postcode,
            type: f.properties.type,
            lng: f.geometry.coordinates[0],
            lat: f.geometry.coordinates[1],
          })),
        );
        setOpen(true);
        setActive(-1);
      } catch {
        /* requête annulée ou hors-ligne : on ignore */
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [value, type]);

  const choose = (s: AddressSuggestion) => {
    skipNext.current = true;
    onSelect(s);
    setOpen(false);
    setItems([]);
  };

  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        value={value}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => items.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (!open || !items.length) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => (a + 1) % items.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => (a <= 0 ? items.length - 1 : a - 1));
          } else if (e.key === "Enter" && active >= 0) {
            e.preventDefault();
            choose(items[active]);
          } else if (e.key === "Escape") setOpen(false);
        }}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        className={className}
      />
      {loading && <Loader2 size={16} className="absolute top-1/2 right-3 -translate-y-1/2 animate-spin text-slate-400" />}
      {open && items.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-50 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
        >
          {items.map((s, i) => (
            <li key={`${s.label}-${i}`} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(s)}
                className={`flex w-full items-start gap-2 px-3 py-2 text-left text-sm hover:bg-brand-50 ${
                  i === active ? "bg-brand-50" : ""
                }`}
              >
                <MapPin size={15} className="mt-0.5 shrink-0 text-slate-400" />
                <span>
                  <span className="font-medium text-slate-800">{s.name}</span>
                  <span className="block text-xs text-slate-500">
                    {s.postalCode} {s.city}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

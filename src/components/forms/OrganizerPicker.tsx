"use client";

import { useMemo, useState } from "react";
import { Check, Plus, Search, X } from "lucide-react";
import { normalize } from "@/lib/geo";
import { ORGANIZER_KINDS } from "@/lib/ratings";
import type { OrganizerOption } from "@/lib/queries";
import { AddressAutocomplete } from "./AddressAutocomplete";
import { FieldError } from "./fields";

type Errors = Record<string, string[] | undefined> | undefined;

/**
 * Sélection d'un organisateur existant, ou création à la volée
 * (Nom, Type, Ville, Code postal, Salle habituelle).
 */
export function OrganizerPicker({
  organizers,
  defaultId,
  errors,
  onSelect,
}: {
  organizers: OrganizerOption[];
  defaultId?: string;
  errors?: Errors;
  onSelect?: (o: OrganizerOption | null) => void;
}) {
  const [selectedId, setSelectedId] = useState(defaultId && organizers.some((o) => o.id === defaultId) ? defaultId : "");
  const [query, setQuery] = useState("");
  const [orgCity, setOrgCity] = useState("");
  const [orgPostalCode, setOrgPostalCode] = useState("");

  const selected = organizers.find((o) => o.id === selectedId) ?? null;
  const creating = selectedId === "__new__";

  const results = useMemo(() => {
    const q = normalize(query);
    const list = q
      ? organizers.filter((o) => normalize(`${o.name} ${o.city} ${o.postalCode}`).includes(q))
      : organizers;
    return list.slice(0, 8);
  }, [organizers, query]);

  const pick = (id: string) => {
    setSelectedId(id);
    onSelect?.(organizers.find((o) => o.id === id) ?? null);
  };

  return (
    <div className="space-y-3">
      <input type="hidden" name="organizerId" value={selectedId} />

      {selected ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-brand-500 bg-brand-50 p-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 font-semibold text-slate-900">
              <Check size={16} className="text-brand-600" /> {selected.name}
            </p>
            <p className="text-sm text-slate-600">
              {selected.city} ({selected.postalCode}){selected.usualVenue ? ` · ${selected.usualVenue}` : ""}
            </p>
          </div>
          <button type="button" onClick={() => pick("")} className="btn-secondary px-3! py-1.5! text-xs">
            Changer
          </button>
        </div>
      ) : creating ? (
        <div className="space-y-3 rounded-xl border-2 border-dashed border-brand-300 bg-white p-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-brand-800">Nouvel organisateur</p>
            <button
              type="button"
              onClick={() => pick("")}
              className="flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              <X size={14} /> Annuler
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className="label">Nom de l&apos;association / du comité *</span>
              <input name="orgName" className="input" placeholder="ex : Comité des fêtes de …" defaultValue={query} />
              <FieldError errors={errors?.orgName} />
            </label>
            <label>
              <span className="label">Type</span>
              <select name="orgKind" className="input" defaultValue="ASSOCIATION">
                {Object.entries(ORGANIZER_KINDS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">Salle habituelle</span>
              <input name="orgVenue" className="input" placeholder="ex : Salle des fêtes" />
            </label>
            <label>
              <span className="label">Ville *</span>
              <AddressAutocomplete
                name="orgCity"
                type="municipality"
                value={orgCity}
                onChange={setOrgCity}
                onSelect={(s) => {
                  setOrgCity(s.city);
                  setOrgPostalCode(s.postalCode);
                }}
                placeholder="Commencez à taper…"
              />
              <FieldError errors={errors?.orgCity} />
            </label>
            <label>
              <span className="label">Code postal *</span>
              <input
                name="orgPostalCode"
                className="input"
                inputMode="numeric"
                maxLength={5}
                value={orgPostalCode}
                onChange={(e) => setOrgPostalCode(e.target.value)}
                placeholder="83000"
              />
              <FieldError errors={errors?.orgPostalCode} />
            </label>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-2">
          <label className="relative block">
            <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un organisateur ou une ville…"
              className="input border-0 pl-9 shadow-none focus:ring-0"
            />
          </label>
          <ul className="mt-1 max-h-64 overflow-auto">
            {results.map((o) => (
              <li key={o.id}>
                <button
                  type="button"
                  onClick={() => pick(o.id)}
                  className="w-full rounded-lg px-3 py-2 text-left hover:bg-brand-50"
                >
                  <span className="block text-sm font-medium text-slate-800">{o.name}</span>
                  <span className="block text-xs text-slate-500">
                    {o.city} ({o.postalCode})
                  </span>
                </button>
              </li>
            ))}
            {results.length === 0 && <li className="px-3 py-2 text-sm text-slate-500">Aucun résultat.</li>}
          </ul>
          <button
            type="button"
            onClick={() => pick("__new__")}
            className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-slate-100 px-3 py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-50"
          >
            <Plus size={16} /> Il n&apos;est pas dans la liste ? Créer l&apos;organisateur
          </button>
        </div>
      )}
      <FieldError errors={errors?.organizerId} />
    </div>
  );
}

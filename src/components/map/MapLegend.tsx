import { REPUTATION_STYLES, type Reputation } from "@/lib/ratings";

const ITEMS: [Reputation, string][] = [
  ["good", "≥ 4/5"],
  ["medium", "2 à 4/5"],
  ["bad", "≤ 2/5"],
  ["none", "Sans avis"],
];

export function MapLegend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
      {ITEMS.map(([rep, label]) => (
        <li key={rep} className="flex items-center gap-1.5">
          <span className="size-3 rounded-full ring-2 ring-white" style={{ background: REPUTATION_STYLES[rep].hex }} />
          {label}
        </li>
      ))}
      <li className="text-slate-500">Épingle = loto à venir · Carré = salle habituelle</li>
    </ul>
  );
}

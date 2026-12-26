import { AlertTriangle, BadgeCheck } from "lucide-react";
import {
  BADGES,
  type BadgeKey,
  formatRating,
  isValidated,
  isWarning,
  reputation,
  REPUTATION_STYLES,
} from "@/lib/ratings";

/**
 * Étoiles en lecture seule, avec remplissage partiel.
 * Deux rangées de caractères « ★ » superposées (bien plus léger que 10 SVG par note).
 */
export function Stars({ value, size = 16 }: { value: number | null | undefined; size?: number }) {
  const pct = Math.max(0, Math.min(100, ((value ?? 0) / 5) * 100));
  return (
    <span
      className="stars relative inline-block leading-none tracking-[0.05em] text-slate-300 select-none"
      style={{ fontSize: size * 1.15 }}
      role="img"
      aria-label={`${formatRating(value)} sur 5`}
    >
      ★★★★★
      <span className="absolute inset-0 overflow-hidden whitespace-nowrap text-amber-400" style={{ width: `${pct}%` }}>
        ★★★★★
      </span>
    </span>
  );
}

/** Pastille colorée « 4,3 ★ (12) » selon la réputation. */
export function RatingPill({
  avg,
  count,
  size = "md",
}: {
  avg: number | null | undefined;
  count: number;
  size?: "sm" | "md" | "lg";
}) {
  const rep = reputation(avg, count);
  const s = REPUTATION_STYLES[rep];
  const sizes = {
    sm: "text-xs px-2 py-0.5 gap-1",
    md: "text-sm px-2.5 py-1 gap-1",
    lg: "text-lg px-3 py-1.5 gap-1.5",
  };
  return (
    <span
      data-rep={rep}
      className={`rating-pill inline-flex shrink-0 items-center rounded-full font-bold ${s.pill} ${sizes[size]}`}
      title={s.label}
    >
      <span aria-hidden className={size === "lg" ? "text-lg leading-none" : "leading-none"}>★</span>
      {count ? formatRating(avg) : "Nouveau"}
      {count > 0 && <span className="font-medium opacity-85">({count})</span>}
    </span>
  );
}

/** Badge de confiance : « Organisateur Validé » ou alerte. */
export function TrustBadge({ avg, count, compact = false }: { avg: number | null | undefined; count: number; compact?: boolean }) {
  if (isValidated(avg, count)) {
    return (
      <span className="trust-badge inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
        <BadgeCheck size={14} /> {compact ? "Validé" : "Organisateur Validé"}
      </span>
    );
  }
  if (isWarning(avg, count)) {
    return (
      <span className="trust-badge inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-red-200">
        <AlertTriangle size={14} /> {compact ? "Prudence" : "Avis négatifs : prudence"}
      </span>
    );
  }
  return null;
}

const SOURCE_LABELS: Record<string, string> = { openagenda: "OpenAgenda", datatourisme: "DATAtourisme" };

/** Indique qu'un loto a été importé d'une source ouverte. */
export function SourceBadge({ source }: { source: string }) {
  return (
    <span className="source-badge rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-sky-200">
      via {SOURCE_LABELS[source] ?? source}
    </span>
  );
}

export function VerdictBadge({ badge }: { badge: string }) {
  const b = BADGES[badge as BadgeKey];
  if (!b) return null;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${b.className}`}>
      <span aria-hidden>{b.emoji}</span> {b.label}
    </span>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-10 text-center">
      <p className="text-base font-semibold text-slate-800">{title}</p>
      {children && <div className="text-sm text-slate-500">{children}</div>}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="section-title mb-3 flex items-end justify-between gap-2">
      <h2 className="text-lg font-bold text-slate-900">{children}</h2>
      {action}
    </div>
  );
}

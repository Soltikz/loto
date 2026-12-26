export const CRITERIA = [
  {
    key: "organisation",
    label: "Organisation & Rythme",
    hint: "Fluidité du tirage, gestion des entractes, attente",
  },
  {
    key: "ambiance",
    label: "Ambiance & Bruit",
    hint: "Acoustique, qualité du micro/sono, calme pendant les parties",
  },
  {
    key: "lotsValue",
    label: "Qualité des lots vs Prix",
    hint: "Valeur des lots, prix des cartons raisonnable ou abusif",
  },
  {
    key: "welcome",
    label: "Accueil & Buvette",
    hint: "Sympathie des bénévoles, prix et choix à la buvette",
  },
  {
    key: "comfort",
    label: "Confort de la salle",
    hint: "Place aux tables, température, stationnement",
  },
] as const;

export type CriterionKey = (typeof CRITERIA)[number]["key"];

export const BADGES = {
  A_REFAIRE: { label: "À refaire", className: "bg-emerald-100 text-emerald-800 ring-emerald-300", emoji: "👍" },
  MITIGE: { label: "Mitigé", className: "bg-amber-100 text-amber-800 ring-amber-300", emoji: "🤔" },
  A_EVITER: { label: "À éviter", className: "bg-red-100 text-red-800 ring-red-300", emoji: "👎" },
} as const;

export type BadgeKey = keyof typeof BADGES;

export const ORGANIZER_KINDS = {
  ASSOCIATION: "Association",
  COMITE_DES_FETES: "Comité des fêtes",
  CLUB_SPORTIF: "Club sportif",
  ECOLE: "École / APE",
  AUTRE: "Autre",
} as const;

export type OrganizerKind = keyof typeof ORGANIZER_KINDS;

export type Reputation = "good" | "medium" | "bad" | "none";

/** Vert ≥ 4, rouge ≤ 2, orange entre les deux, gris sans avis. */
export function reputation(avg: number | null | undefined, count: number): Reputation {
  if (!count || avg == null) return "none";
  if (avg >= 4) return "good";
  if (avg <= 2) return "bad";
  return "medium";
}

export const REPUTATION_STYLES: Record<Reputation, { hex: string; pill: string; label: string }> = {
  good: { hex: "#17704a", pill: "bg-emerald-600 text-white", label: "Bien noté" },
  medium: { hex: "#a35200", pill: "bg-amber-500 text-white", label: "Moyen" },
  bad: { hex: "#b3261e", pill: "bg-red-600 text-white", label: "Mal noté" },
  none: { hex: "#6b6a80", pill: "bg-gray-400 text-white", label: "Pas encore d'avis" },
};

/** Badge « Organisateur Validé » : moyenne ≥ 4 avec au moins 3 avis. */
export function isValidated(avg: number | null | undefined, count: number): boolean {
  return avg != null && avg >= 4 && count >= MIN_REVIEWS_FOR_BADGE;
}

/** Nombre d'avis minimum avant d'afficher un badge « Validé » ou « Prudence ». */
export const MIN_REVIEWS_FOR_BADGE = 3;

/** Alerte visuelle : moyenne < 2,5 avec au moins 3 avis (un seul avis ne suffit pas). */
export function isWarning(avg: number | null | undefined, count: number): boolean {
  return avg != null && count >= MIN_REVIEWS_FOR_BADGE && avg < 2.5;
}

export function formatRating(avg: number | null | undefined): string {
  return avg == null
    ? "–"
    : avg.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** Nombre de signalements (de personnes différentes) qui masque automatiquement un avis en attendant modération. */
export const AUTO_HIDE_THRESHOLD = 3;

export const REPORT_REASONS = {
  FAUX: "Faux avis / je doute que l'auteur soit venu",
  INSULTANT: "Propos injurieux ou haineux",
  DIFFAMATOIRE: "Accusations graves non fondées",
  DONNEES_PERSO: "Contient des données personnelles",
  AUTRE: "Autre raison",
} as const;

export type ReportReason = keyof typeof REPORT_REASONS;

export const EVENT_REPORT_REASONS = {
  ANNULE: "Ce loto est annulé ou reporté",
  ERREUR: "Date, horaire ou lieu erroné",
  ORGANISATEUR: "Mauvais organisateur indiqué",
  FAUX: "Fausse annonce ou publicité",
  AUTRE: "Autre raison",
} as const;

export type EventReportReason = keyof typeof EVENT_REPORT_REASONS;

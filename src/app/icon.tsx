import { brandIcon } from "@/lib/brand-icon";
// Couleur : rouge cerise. Next calcule l’adresse de l’icône d’après ce fichier : le modifier oblige les navigateurs à la recharger.

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return brandIcon(64);
}

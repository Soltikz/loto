import { brandIcon } from "@/lib/brand-icon";
// Couleur : rouge cerise. Next calcule l’adresse de l’icône d’après ce fichier : le modifier oblige les navigateurs à la recharger.

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return brandIcon(180, 0.1);
}

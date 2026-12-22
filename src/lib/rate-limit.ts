import { prisma } from "@/lib/prisma";

/**
 * Limiteur de débit (fenêtre glissante) stocké en base : les compteurs sont communs à toutes
 * les instances du serveur, y compris sur un hébergement « serverless » comme Vercel.
 */

/** Renvoie true si l'action est autorisée, false si la limite est atteinte. */
export async function rateLimit(key: string, max: number, windowMs: number): Promise<boolean> {
  const now = Date.now();
  const recent = await prisma.rateHit.count({ where: { key, createdAt: { gt: new Date(now - windowMs) } } });
  if (recent >= max) return false;
  await prisma.rateHit.create({ data: { key, expiresAt: new Date(now + windowMs) } });
  // Nettoyage occasionnel des lignes périmées.
  if (Math.random() < 0.02) await prisma.rateHit.deleteMany({ where: { expiresAt: { lt: new Date(now) } } });
  return true;
}

/** Remet le compteur à zéro (ex : connexion réussie). */
export async function resetRateLimit(key: string): Promise<void> {
  await prisma.rateHit.deleteMany({ where: { key } });
}

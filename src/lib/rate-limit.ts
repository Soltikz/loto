import "server-only";

/**
 * Limiteur de débit en mémoire (fenêtre glissante simple).
 * Suffisant pour un serveur unique ; derrière plusieurs instances,
 * le remplacer par un stockage partagé (Redis, Upstash…).
 */
const hits = new Map<string, number[]>();

/** Renvoie true si l'action est autorisée, false si la limite est atteinte. */
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);

  // Nettoyage occasionnel pour ne pas grossir indéfiniment.
  if (hits.size > 10_000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  }
  return true;
}

/** Remet le compteur à zéro (ex : connexion réussie). */
export function resetRateLimit(key: string) {
  hits.delete(key);
}

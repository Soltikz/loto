/** Réponse d'un ressort amorti : part de 0, arrive à 1. `t` va de 0 à 1, `raideur` règle la vitesse d'arrivée. */
export function ressort(t: number, raideur: number, amorti = 0.75): number {
  if (t >= 1) return 1;
  const w = raideur * Math.sqrt(1 - amorti * amorti);
  return 1 - Math.exp(-amorti * raideur * t) * (Math.cos(w * t) + ((amorti * raideur) / w) * Math.sin(w * t));
}

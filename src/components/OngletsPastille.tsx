"use client";

import { useLayoutEffect, useRef } from "react";
import { ressort } from "@/lib/ressort";

/** Doit suivre `p-1` et `gap-1` de la barre d'onglets. */
const MARGE = 4;
const ECART = 4;
const DUREE = 480;

/** Découpe qui ne laisse voir que la pastille, du bord `g` au bord `d` (en numéros d'onglet). */
function decoupe(g: number, d: number) {
  const colonne = `((100% - ${2 * MARGE + 2 * ECART}px) / 3)`;
  const gauche = `calc(${MARGE}px + ${colonne} * ${g} + ${ECART * g}px)`;
  const droite = `calc(100% - ${MARGE}px - ${colonne} * ${d} - ${ECART * (d - 1)}px)`;
  return `inset(${MARGE}px ${droite} ${MARGE}px ${gauche} round 5px)`;
}

// Chaque page a sa propre barre d'onglets : le trajet en cours est gardé ici pour se poursuivre
// d'une barre à la suivante (page quittée → écran de chargement → nouvelle page).
let trajet = { de: 0, vers: 0, debut: 0, vuA: -Infinity };

export function OngletsPastille({ index, children }: { index: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const maintenant = performance.now();
    // Arrivée depuis une page sans onglets : la pastille est posée directement à sa place.
    if (maintenant - trajet.vuA > 2000) trajet = { de: index, vers: index, debut: 0, vuA: maintenant };
    else if (trajet.vers !== index) trajet = { de: trajet.vers, vers: index, debut: maintenant, vuA: maintenant };

    // Noté au démontage, avant que la barre suivante ne s'installe : c'est ce qui les relie.
    const quitter = () => {
      trajet.vuA = performance.now();
    };
    const { de, vers, debut } = trajet;
    const ecoule = maintenant - debut;
    if (!el || de === vers || ecoule >= DUREE) return quitter;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return quitter;

    // Le bord avant (côté destination) est plus raide que le bord arrière : la pastille s'étire.
    const images = Array.from({ length: 31 }, (_, i) => {
      const avant = de + (vers - de) * ressort(i / 30, 14);
      const arriere = de + (vers - de) * ressort(i / 30, 8);
      const [g, d] = vers > de ? [arriere, avant] : [avant, arriere];
      return { clipPath: decoupe(g, d + 1) };
    });
    const animation = el.animate(images, { duration: DUREE, easing: "linear" });
    animation.currentTime = ecoule;
    return () => {
      animation.cancel();
      quitter();
    };
  }, [index]);

  return (
    <div
      ref={ref}
      aria-hidden
      className="pastille pointer-events-none absolute inset-0 grid grid-cols-3 gap-1 p-1"
      style={{ clipPath: decoupe(index, index + 1) }}
    >
      {children}
    </div>
  );
}

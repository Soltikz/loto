"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { THEME_KEY } from "@/lib/theme";

/** Bascule clair / sombre. L'icône affichée est choisie en CSS, donc juste dès le premier rendu. */
export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const read = () => setDark(document.documentElement.dataset.theme === "dark");
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Navigation privée stricte : le choix vaut pour la page en cours.
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className="grid size-11 cursor-pointer place-items-center text-slate-900 hover:bg-slate-100"
      aria-label="Mode sombre"
      aria-pressed={dark}
      title={dark ? "Passer en mode clair" : "Passer en mode sombre"}
    >
      <Moon size={18} aria-hidden className="in-data-[theme=dark]:hidden" />
      <Sun size={18} aria-hidden className="hidden in-data-[theme=dark]:block" />
    </button>
  );
}

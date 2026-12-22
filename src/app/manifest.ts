import type { MetadataRoute } from "next";

/** Permet d'ajouter le site à l'écran d'accueil du téléphone comme une application. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LotoAvis — Agenda des lotos & avis",
    short_name: "LotoAvis",
    description: "Les prochains lotos près de chez vous et les avis des joueurs.",
    lang: "fr",
    start_url: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#4f46e5",
    icons: [192, 512].map((s) => ({ src: `/icones/${s}`, sizes: `${s}x${s}`, type: "image/png", purpose: "any" as const })),
  };
}

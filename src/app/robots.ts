import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Pages personnelles, formulaires et administration : rien à indexer.
      disallow: ["/admin/", "/api/", "/connexion", "/inscription", "/mot-de-passe-oublie", "/reinitialiser-mot-de-passe", "/compte", "/avis/nouveau", "/lotos/nouveau", "/ajouter"],
    },
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}

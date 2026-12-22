import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { SITE } from "@/lib/site";

// Régénéré au plus toutes les heures.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [events, organizers] = await Promise.all([
    prisma.event.findMany({ where: { hidden: false, startsAt: { gte: new Date() } }, select: { id: true, importedAt: true, createdAt: true } }),
    prisma.organizer.findMany({ select: { slug: true, lastReviewAt: true, createdAt: true } }),
  ]);
  const u = (path: string) => `${SITE.url}${path}`;
  return [
    { url: u("/"), changeFrequency: "daily", priority: 1 },
    { url: u("/lotos"), changeFrequency: "daily", priority: 0.9 },
    { url: u("/carte"), changeFrequency: "daily", priority: 0.8 },
    { url: u("/organisateurs"), changeFrequency: "daily", priority: 0.8 },
    ...events.map((e) => ({ url: u(`/lotos/${e.id}`), lastModified: e.importedAt ?? e.createdAt, changeFrequency: "weekly" as const })),
    ...organizers.map((o) => ({
      url: u(`/organisateurs/${o.slug}`),
      lastModified: o.lastReviewAt ?? o.createdAt,
      changeFrequency: "weekly" as const,
    })),
    { url: u("/charte-des-avis"), changeFrequency: "yearly", priority: 0.2 },
    { url: u("/mentions-legales"), changeFrequency: "yearly", priority: 0.1 },
    { url: u("/confidentialite"), changeFrequency: "yearly", priority: 0.1 },
  ];
}

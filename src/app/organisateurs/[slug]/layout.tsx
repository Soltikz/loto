import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

/**
 * Vérifie que l'organisateur existe AVANT le streaming de la page (et de son squelette loading.tsx) :
 * un lien inconnu renvoie ainsi un vrai code HTTP 404 (important pour le référencement).
 */
export default async function OrganizerLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const exists = await prisma.organizer.findUnique({ where: { slug: (await params).slug }, select: { id: true } });
  if (!exists) notFound();
  return children;
}

import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

/**
 * Vérifie que le loto existe AVANT le streaming de la page (et de son squelette loading.tsx) :
 * un identifiant inconnu renvoie ainsi un vrai code HTTP 404 (important pour le référencement).
 */
export default async function EventLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const event = await prisma.event.findUnique({ where: { id: (await params).id }, select: { hidden: true } });
  // Une annonce masquée par la modération n'est visible que des administrateurs.
  if (!event || (event.hidden && (await auth())?.user?.role !== "ADMIN")) notFound();
  return children;
}

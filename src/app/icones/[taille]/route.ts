import { brandIcon } from "@/lib/brand-icon";

/** Icônes de l'application installée (voir manifest.ts). */
export async function GET(_req: Request, { params }: { params: Promise<{ taille: string }> }) {
  const { taille } = await params;
  if (taille !== "192" && taille !== "512") return new Response("Introuvable", { status: 404 });
  return brandIcon(Number(taille), 0.1);
}

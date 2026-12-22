"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import { recomputeOrganizerStats } from "@/lib/queries";
import { rateLimit } from "@/lib/rate-limit";

export type AccountState = { error?: string; success?: string } | undefined;

export async function updatePseudoAction(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Vous n'êtes pas connecté." };
  if (!await rateLimit(`pseudo:${session.user.id}`, 5, 60 * 60_000)) return { error: "Trop de modifications, réessayez plus tard." };
  const name = z.string().trim().min(2).max(40).safeParse(formData.get("name"));
  if (!name.success) return { error: "Le pseudo doit contenir entre 2 et 40 caractères." };
  await prisma.user.update({ where: { id: session.user.id }, data: { name: name.data } });
  revalidatePath("/", "layout");
  return { success: "Pseudo mis à jour." };
}

/**
 * Suppression définitive du compte : avis et signalements sont effacés (cascade),
 * les annonces de lotos restent mais ne sont plus rattachées à personne.
 */
export async function deleteAccountAction(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Vous n'êtes pas connecté." };
  if (String(formData.get("confirmation") ?? "").trim() !== "SUPPRIMER") {
    return { error: "Saisissez SUPPRIMER en majuscules pour confirmer." };
  }
  const reviewed = await prisma.review.findMany({
    where: { userId: session.user.id },
    select: { organizerId: true },
    distinct: ["organizerId"],
  });
  await prisma.user.delete({ where: { id: session.user.id } });
  for (const r of reviewed) await recomputeOrganizerStats(r.organizerId);
  revalidatePath("/", "layout");
  await signOut({ redirectTo: "/" });
}

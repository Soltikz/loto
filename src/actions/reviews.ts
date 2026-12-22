"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { resolveOrganizer, type FieldErrors } from "@/lib/organizers";
import { recomputeOrganizerStats } from "@/lib/queries";
import { rateLimit } from "@/lib/rate-limit";
import { isEmailVerified, NOT_VERIFIED_MESSAGE } from "@/lib/verification";
import { parisToDate, parisToday } from "@/lib/time";
import { formatDateShort, parisDay } from "@/lib/format";

export type FormState = { error?: string; fieldErrors?: FieldErrors } | undefined;

const score = z.coerce.number({ message: "Note requise" }).int().min(1, "Note requise").max(5);

const reviewSchema = z.object({
  organisation: score,
  ambiance: score,
  lotsValue: score,
  welcome: score,
  comfort: score,
  badge: z.enum(["A_REFAIRE", "MITIGE", "A_EVITER"], { message: "Choisissez un verdict" }),
  // Date « calendaire » du loto, comparée à la date du jour à Paris (indépendant du fuseau du serveur).
  eventDate: z
    .string({ message: "Date du loto requise" })
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date du loto requise")
    .refine((d) => d <= parisToday(), "Le loto doit avoir déjà eu lieu")
    .refine((d) => d >= "2000-01-01", "Date invalide"),
  comment: z.string().trim().max(2000, "2000 caractères maximum").optional(),
  eventId: z.string().optional(),
});

const ALREADY = "Vous avez déjà donné votre avis sur un loto de cet organisateur à cette date.";

export async function createReviewAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Vous devez être connecté pour publier un avis." };
  const userId = session.user.id;
  if (!(await isEmailVerified(userId))) return { error: NOT_VERIFIED_MESSAGE };

  if (!await rateLimit(`review:${userId}`, 10, 60 * 60_000)) {
    return { error: "Trop d'avis publiés en peu de temps. Réessayez dans une heure." };
  }

  const parsed = reviewSchema.safeParse(Object.fromEntries(formData));

  // Loto évalué (lien depuis sa fiche) : il doit correspondre à l'organisateur et à la date saisis.
  // Vérifié avant de créer un éventuel nouvel organisateur.
  const eventId = parsed.success ? parsed.data.eventId : undefined;
  let event = eventId
    ? await prisma.event.findFirst({
        where: { id: eventId, hidden: false },
        select: { id: true, organizerId: true, startsAt: true },
      })
    : null;
  if (parsed.success && event) {
    if (event.organizerId && String(formData.get("organizerId")) !== event.organizerId) {
      return { fieldErrors: { organizerId: ["Ce loto est organisé par quelqu'un d'autre : choisissez son organisateur."] } };
    }
    if (parisDay(event.startsAt) !== parsed.data.eventDate) {
      return { fieldErrors: { eventDate: [`Ce loto a lieu le ${formatDateShort(event.startsAt)} : gardez cette date.`] } };
    }
  }

  // On ne crée l'organisateur à la volée que si tout le formulaire est valide.
  const org = await resolveOrganizer(formData, userId, { dryRun: !parsed.success });

  const fieldErrors: FieldErrors = {
    ...(parsed.success ? {} : parsed.error.flatten().fieldErrors),
    ...("errors" in org ? org.errors : {}),
  };
  if (!parsed.success || "errors" in org) return { fieldErrors };

  const d = parsed.data;
  const eventDate = new Date(`${d.eventDate}T00:00:00.000Z`);
  const overall = (d.organisation + d.ambiance + d.lotsValue + d.welcome + d.comfort) / 5;

  // Un seul avis par joueur, par organisateur et par date de loto.
  const existing = await prisma.review.findUnique({
    where: { userId_organizerId_eventDate: { userId, organizerId: org.id, eventDate } },
    select: { id: true },
  });
  if (existing) return { error: ALREADY };

  // Avis saisi sans passer par la fiche d'un loto : on retrouve le loto de cet organisateur ce jour-là.
  if (!event) {
    const dayStart = parisToDate(d.eventDate);
    event = await prisma.event.findFirst({
      where: { organizerId: org.id, hidden: false, startsAt: { gte: dayStart, lt: new Date(+dayStart + 86_400_000) } },
      select: { id: true, organizerId: true, startsAt: true },
      orderBy: { startsAt: "asc" },
    });
  }

  try {
    await prisma.review.create({
      data: {
        organizerId: org.id,
        userId,
        eventId: event?.id ?? null,
        organisation: d.organisation,
        ambiance: d.ambiance,
        lotsValue: d.lotsValue,
        welcome: d.welcome,
        comfort: d.comfort,
        overall,
        badge: d.badge,
        eventDate,
        comment: d.comment || null,
      },
    });
  } catch (e) {
    // Double clic / deux onglets : la contrainte d'unicité a joué.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { error: ALREADY };
    throw e;
  }
  await recomputeOrganizerStats(org.id);

  // Loto importé sans organisateur : le joueur qui le note complète l'information.
  if (event && !event.organizerId) {
    await prisma.event.updateMany({ where: { id: event.id, organizerId: null }, data: { organizerId: org.id } });
  }

  revalidatePath("/", "layout");
  redirect(`/organisateurs/${org.slug}?merci=1#avis`);
}

const editSchema = reviewSchema.pick({
  organisation: true,
  ambiance: true,
  lotsValue: true,
  welcome: true,
  comfort: true,
  badge: true,
  comment: true,
});

/** L'auteur modifie ses notes et son commentaire (ni l'organisateur ni la date). */
export async function updateReviewAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Vous devez être connecté." };
  if (!(await isEmailVerified(session.user.id))) return { error: NOT_VERIFIED_MESSAGE };
  if (!await rateLimit(`review-edit:${session.user.id}`, 20, 60 * 60_000)) return { error: "Trop de modifications, réessayez plus tard." };

  const review = await prisma.review.findUnique({
    where: { id: String(formData.get("reviewId") ?? "") },
    select: { id: true, userId: true, organizerId: true, organizer: { select: { slug: true } } },
  });
  if (!review || review.userId !== session.user.id) return { error: "Avis introuvable." };

  const parsed = editSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };
  const d = parsed.data;

  await prisma.review.update({
    where: { id: review.id },
    data: {
      ...d,
      comment: d.comment || null,
      overall: (d.organisation + d.ambiance + d.lotsValue + d.welcome + d.comfort) / 5,
    },
  });
  await recomputeOrganizerStats(review.organizerId);
  revalidatePath("/", "layout");
  redirect(`/organisateurs/${review.organizer.slug}#avis`);
}

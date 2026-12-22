"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { recomputeOrganizerStats } from "@/lib/queries";
import { rateLimit } from "@/lib/rate-limit";
import { isEmailVerified, NOT_VERIFIED_MESSAGE } from "@/lib/verification";
import {
  AUTO_HIDE_THRESHOLD,
  EVENT_REPORT_REASONS,
  REPORT_REASONS,
  type EventReportReason,
  type ReportReason,
} from "@/lib/moderation";

export type ReportState = { ok?: boolean; error?: string } | undefined;

const reportSchema = z.object({
  reviewId: z.string().min(1),
  reason: z.enum(Object.keys(REPORT_REASONS) as [ReportReason, ...ReportReason[]], {
    message: "Choisissez un motif",
  }),
  details: z.string().trim().max(500).optional(),
});

export async function reportReviewAction(_prev: ReportState, formData: FormData): Promise<ReportState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Connectez-vous pour signaler un avis." };
  if (!(await isEmailVerified(session.user.id))) return { error: NOT_VERIFIED_MESSAGE };
  if (!await rateLimit(`report:${session.user.id}`, 20, 60 * 60_000)) return { error: "Trop de signalements, réessayez plus tard." };

  const parsed = reportSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Signalement invalide" };
  const { reviewId, reason, details } = parsed.data;

  const review = await prisma.review.findUnique({ where: { id: reviewId }, select: { userId: true, organizerId: true, hidden: true } });
  if (!review) return { error: "Avis introuvable." };
  if (review.userId === session.user.id) return { error: "Vous ne pouvez pas signaler votre propre avis." };

  await prisma.report.upsert({
    where: { reviewId_userId: { reviewId, userId: session.user.id } },
    create: { reviewId, userId: session.user.id, reason, details: details || null },
    update: { reason, details: details || null, status: "OPEN" },
  });

  const open = await prisma.report.count({ where: { reviewId, status: "OPEN" } });
  if (open >= AUTO_HIDE_THRESHOLD && !review.hidden) {
    await prisma.review.update({ where: { id: reviewId }, data: { hidden: true } });
    await recomputeOrganizerStats(review.organizerId);
    revalidatePath("/", "layout");
  }
  return { ok: true };
}

/** Suppression de son propre avis (droit de retrait). */
export async function deleteOwnReviewAction(formData: FormData) {
  const session = await auth();
  const reviewId = String(formData.get("reviewId") ?? "");
  if (!session?.user?.id || !reviewId) return;
  const review = await prisma.review.findUnique({ where: { id: reviewId }, select: { userId: true, organizerId: true } });
  if (!review || review.userId !== session.user.id) return;
  await prisma.review.delete({ where: { id: reviewId } });
  await recomputeOrganizerStats(review.organizerId);
  revalidatePath("/", "layout");
}

/** Décision d'un administrateur sur un avis signalé. */
export async function moderateReviewAction(formData: FormData) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return;
  const reviewId = String(formData.get("reviewId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const review = await prisma.review.findUnique({ where: { id: reviewId }, select: { organizerId: true } });
  if (!review) return;

  if (decision === "hide") {
    await prisma.$transaction([
      prisma.review.update({ where: { id: reviewId }, data: { hidden: true } }),
      prisma.report.updateMany({ where: { reviewId, status: "OPEN" }, data: { status: "ACTIONED" } }),
    ]);
  } else if (decision === "restore") {
    // Avis jugé conforme : on le réaffiche et on clôt les signalements.
    await prisma.$transaction([
      prisma.review.update({ where: { id: reviewId }, data: { hidden: false } }),
      prisma.report.updateMany({ where: { reviewId, status: "OPEN" }, data: { status: "DISMISSED" } }),
    ]);
  } else if (decision === "delete") {
    await prisma.review.delete({ where: { id: reviewId } });
  } else return;

  await recomputeOrganizerStats(review.organizerId);
  revalidatePath("/", "layout");
}

/** Droit de réponse : un administrateur publie (ou retire) la réponse transmise par l'organisateur. */
export async function replyToReviewAction(formData: FormData) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return;
  const reviewId = String(formData.get("reviewId") ?? "");
  const reply = String(formData.get("reply") ?? "").trim().slice(0, 2000);
  await prisma.review.updateMany({
    where: { id: reviewId },
    data: { orgReply: reply || null, orgReplyAt: reply ? new Date() : null },
  });
  revalidatePath("/", "layout");
}

const eventReportSchema = z.object({
  eventId: z.string().min(1),
  reason: z.enum(Object.keys(EVENT_REPORT_REASONS) as [EventReportReason, ...EventReportReason[]], {
    message: "Choisissez un motif",
  }),
  details: z.string().trim().max(500).optional(),
});

export async function reportEventAction(_prev: ReportState, formData: FormData): Promise<ReportState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Connectez-vous pour signaler une annonce." };
  if (!(await isEmailVerified(session.user.id))) return { error: NOT_VERIFIED_MESSAGE };
  if (!await rateLimit(`report:${session.user.id}`, 20, 60 * 60_000)) return { error: "Trop de signalements, réessayez plus tard." };

  const parsed = eventReportSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Signalement invalide" };
  const { eventId, reason, details } = parsed.data;
  if (!(await prisma.event.findUnique({ where: { id: eventId }, select: { id: true } }))) return { error: "Loto introuvable." };

  await prisma.eventReport.upsert({
    where: { eventId_userId: { eventId, userId: session.user.id } },
    create: { eventId, userId: session.user.id, reason, details: details || null },
    update: { reason, details: details || null, status: "OPEN" },
  });
  if ((await prisma.eventReport.count({ where: { eventId, status: "OPEN" } })) >= AUTO_HIDE_THRESHOLD) {
    await prisma.event.update({ where: { id: eventId }, data: { hidden: true } });
    revalidatePath("/", "layout");
  }
  return { ok: true };
}

/** Décision d'un administrateur sur une annonce signalée. */
export async function moderateEventAction(formData: FormData) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return;
  const eventId = String(formData.get("eventId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (decision !== "hide" && decision !== "restore") return;
  await prisma.$transaction([
    prisma.event.updateMany({ where: { id: eventId }, data: { hidden: decision === "hide" } }),
    prisma.eventReport.updateMany({
      where: { eventId, status: "OPEN" },
      data: { status: decision === "hide" ? "ACTIONED" : "DISMISSED" },
    }),
  ]);
  revalidatePath("/", "layout");
}

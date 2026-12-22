"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { departmentFromPostalCode, geocodePlace } from "@/lib/geocode";
import { resolveOrganizer, type FieldErrors } from "@/lib/organizers";
import { rateLimit } from "@/lib/rate-limit";
import { isEmailVerified, NOT_VERIFIED_MESSAGE } from "@/lib/verification";
import { parisToDate } from "@/lib/time";
import { canEditEvent } from "@/lib/permissions";
import { defaultTitle } from "@/lib/titles";

export type FormState = { error?: string; fieldErrors?: FieldErrors } | undefined;

const time = z.string().regex(/^\d{2}:\d{2}$/, "Heure invalide");
const optionalNumber = z.preprocess(
  (v) => (v === "" || v == null ? undefined : Number(v)),
  z.number().finite().optional(),
);

const eventSchema = z.object({
  title: z.string().trim().max(120).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date requise"),
  startTime: time,
  doorsOpen: time.optional().or(z.literal("")),
  venue: z.string().trim().min(2, "Nom de la salle requis"),
  address: z.string().trim().optional(),
  city: z.string().trim().min(2, "Ville requise"),
  postalCode: z.string().trim().regex(/^\d{5}$/, "Code postal à 5 chiffres"),
  lat: optionalNumber,
  lng: optionalNumber,
  cardPrice: z.string().trim().max(200).optional(),
  prizes: z.string().trim().max(500).optional(),
  info: z.string().trim().max(2000).optional(),
});

export async function createEventAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Vous devez être connecté pour annoncer un loto." };
  if (!(await isEmailVerified(session.user.id))) return { error: NOT_VERIFIED_MESSAGE };
  if (!await rateLimit(`event:${session.user.id}`, 10, 60 * 60_000)) {
    return { error: "Trop d'annonces publiées en peu de temps. Réessayez dans une heure." };
  }

  const parsed = eventSchema.safeParse(Object.fromEntries(formData));
  // On ne crée l'organisateur à la volée que si tout le formulaire est valide.
  const org = await resolveOrganizer(formData, session.user.id, { dryRun: !parsed.success });

  const fieldErrors: FieldErrors = {
    ...(parsed.success ? {} : parsed.error.flatten().fieldErrors),
    ...("errors" in org ? org.errors : {}),
  };
  if (!parsed.success || "errors" in org) return { fieldErrors };

  const d = parsed.data;
  // Heure de Paris, quel que soit le fuseau du serveur (gère l'heure d'été).
  const startsAt = parisToDate(d.date, d.startTime);
  if (Number.isNaN(+startsAt) || startsAt.getTime() < Date.now() - 3600_000) {
    return { fieldErrors: { date: ["La date doit être dans le futur"] } };
  }

  // Coordonnées issues de l'autocomplétion, sinon géocodage serveur.
  let lat = typeof d.lat === "number" ? d.lat : null;
  let lng = typeof d.lng === "number" ? d.lng : null;
  let city = d.city;
  if (lat == null || lng == null) {
    const geo = await geocodePlace({ address: d.address, venue: d.venue, city: d.city, postalCode: d.postalCode });
    if (geo) {
      lat = geo.lat;
      lng = geo.lng;
      city = geo.city || city;
    }
  }

  const organizer = await prisma.organizer.findUniqueOrThrow({ where: { id: org.id } });

  const event = await prisma.event.create({
    data: {
      title: d.title || defaultTitle(organizer.name),
      organizerId: organizer.id,
      startsAt,
      doorsOpen: d.doorsOpen || null,
      venue: d.venue,
      address: d.address || null,
      city,
      postalCode: d.postalCode,
      department: departmentFromPostalCode(d.postalCode),
      lat,
      lng,
      cardPrice: d.cardPrice || null,
      prizes: d.prizes || null,
      info: d.info || null,
      createdById: session.user.id,
    },
  });

  // Si l'organisateur n'avait pas encore de position, on lui donne celle de la salle.
  if (organizer.lat == null && lat != null) {
    await prisma.organizer.update({
      where: { id: organizer.id },
      data: { lat, lng, usualVenue: organizer.usualVenue ?? d.venue, address: organizer.address ?? d.address },
    });
  }

  revalidatePath("/", "layout");
  redirect(`/lotos/${event.id}?nouveau=1`);
}

const eventData = (d: z.infer<typeof eventSchema>) => ({
  doorsOpen: d.doorsOpen || null,
  venue: d.venue,
  address: d.address || null,
  postalCode: d.postalCode,
  department: departmentFromPostalCode(d.postalCode),
  cardPrice: d.cardPrice || null,
  prizes: d.prizes || null,
  info: d.info || null,
});

/** L'auteur d'une annonce (ou un administrateur) corrige un loto à venir saisi sur le site. */
export async function updateEventAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Vous devez être connecté." };
  if (!(await isEmailVerified(session.user.id))) return { error: NOT_VERIFIED_MESSAGE };
  if (!await rateLimit(`event-edit:${session.user.id}`, 20, 60 * 60_000)) return { error: "Trop de modifications, réessayez plus tard." };

  const event = await prisma.event.findUnique({
    where: { id: String(formData.get("eventId") ?? "") },
    include: { organizer: { select: { name: true } } },
  });
  if (!event || !canEditEvent(event, session.user)) return { error: "Vous ne pouvez pas modifier ce loto." };

  const parsed = eventSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };
  const d = parsed.data;
  const startsAt = parisToDate(d.date, d.startTime);
  if (Number.isNaN(+startsAt) || startsAt.getTime() < Date.now() - 3600_000) {
    return { fieldErrors: { date: ["La date doit être dans le futur"] } };
  }

  let lat = typeof d.lat === "number" ? d.lat : null;
  let lng = typeof d.lng === "number" ? d.lng : null;
  if (lat == null || lng == null) {
    const geo = await geocodePlace({ address: d.address, venue: d.venue, city: d.city, postalCode: d.postalCode });
    lat = geo?.lat ?? null;
    lng = geo?.lng ?? null;
  }

  await prisma.event.update({
    where: { id: event.id },
    data: {
      ...eventData(d),
      title: d.title || (event.organizer ? defaultTitle(event.organizer.name) : event.title),
      startsAt,
      timeConfirmed: true,
      city: d.city,
      lat,
      lng,
    },
  });
  revalidatePath("/", "layout");
  redirect(`/lotos/${event.id}`);
}

/**
 * Suppression d'une annonce : par son auteur tant qu'aucun joueur ne l'a notée, ou par un administrateur.
 * Les lotos importés sont masqués et non supprimés, sinon le prochain import les recréerait.
 */
export async function deleteEventAction(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) return;
  const event = await prisma.event.findUnique({
    where: { id: String(formData.get("eventId") ?? "") },
    select: { id: true, source: true, createdById: true, _count: { select: { reviews: true } } },
  });
  if (!event) return;
  const admin = session.user.role === "ADMIN";
  if (!admin && (event.createdById !== session.user.id || event._count.reviews > 0)) return;

  if (event.source === "community") await prisma.event.delete({ where: { id: event.id } });
  else await prisma.event.update({ where: { id: event.id }, data: { hidden: true } });
  revalidatePath("/", "layout");
  redirect("/lotos");
}

/** Administrateur : retire un organisateur rattaché par erreur. */
export async function removeOrganizerAction(formData: FormData) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return;
  await prisma.event.updateMany({ where: { id: String(formData.get("eventId") ?? "") }, data: { organizerId: null } });
  revalidatePath("/", "layout");
}

/**
 * Rattache un organisateur (existant ou créé à la volée) à un loto importé qui n'en a pas.
 * Ne remplace jamais un organisateur déjà renseigné.
 */
export async function assignOrganizerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Vous devez être connecté." };
  if (!(await isEmailVerified(session.user.id))) return { error: NOT_VERIFIED_MESSAGE };
  if (!await rateLimit(`assign:${session.user.id}`, 20, 60 * 60_000)) return { error: "Trop de modifications, réessayez plus tard." };

  const eventId = String(formData.get("eventId") ?? "");
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { id: true, organizerId: true } });
  if (!event) return { error: "Loto introuvable." };
  if (event.organizerId) return { error: "Un organisateur est déjà indiqué pour ce loto." };

  const org = await resolveOrganizer(formData, session.user.id);
  if ("errors" in org) return { fieldErrors: org.errors };

  await prisma.event.updateMany({ where: { id: eventId, organizerId: null }, data: { organizerId: org.id } });
  revalidatePath("/", "layout");
  redirect(`/lotos/${eventId}`);
}

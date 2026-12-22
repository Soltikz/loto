import "server-only";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { departmentFromPostalCode, geocodePlace } from "@/lib/geocode";
import { slugify } from "@/lib/geo";
import { ORGANIZER_KINDS } from "@/lib/ratings";

export const newOrganizerSchema = z.object({
  orgName: z.string().trim().min(3, "Nom de l'organisateur trop court"),
  orgKind: z.enum(Object.keys(ORGANIZER_KINDS) as [string, ...string[]]).default("ASSOCIATION"),
  orgCity: z.string().trim().min(2, "Ville requise"),
  orgPostalCode: z.string().trim().regex(/^\d{5}$/, "Code postal à 5 chiffres"),
  orgVenue: z.string().trim().optional(),
});

export type FieldErrors = Record<string, string[] | undefined>;

async function uniqueSlug(base: string): Promise<string> {
  let slug = base || "organisateur";
  for (let i = 2; await prisma.organizer.findUnique({ where: { slug } }); i++) slug = `${base}-${i}`;
  return slug;
}

/**
 * Renvoie l'id d'un organisateur existant (champ organizerId) ou en crée un
 * à la volée à partir des champs org* du formulaire (géocodé automatiquement).
 */
export async function resolveOrganizer(
  formData: FormData,
  userId: string,
  { dryRun = false }: { dryRun?: boolean } = {},
): Promise<{ id: string; slug: string } | { errors: FieldErrors }> {
  const organizerId = String(formData.get("organizerId") ?? "");
  if (organizerId && organizerId !== "__new__") {
    const existing = await prisma.organizer.findUnique({ where: { id: organizerId }, select: { id: true, slug: true } });
    return existing ?? { errors: { organizerId: ["Organisateur introuvable"] } };
  }
  if (organizerId !== "__new__") return { errors: { organizerId: ["Choisissez ou créez un organisateur"] } };

  const parsed = newOrganizerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors };
  const d = parsed.data;
  if (dryRun) return { id: "", slug: "" };

  // Doublon probable : même nom dans la même ville.
  const dup = await prisma.organizer.findFirst({
    where: { name: d.orgName, postalCode: d.orgPostalCode },
    select: { id: true, slug: true },
  });
  if (dup) return dup;

  const geo = await geocodePlace({ venue: d.orgVenue, city: d.orgCity, postalCode: d.orgPostalCode });
  const created = await prisma.organizer.create({
    data: {
      slug: await uniqueSlug(slugify(`${d.orgName} ${d.orgCity}`)),
      name: d.orgName,
      kind: d.orgKind,
      city: geo?.city || d.orgCity,
      postalCode: d.orgPostalCode,
      department: departmentFromPostalCode(d.orgPostalCode),
      usualVenue: d.orgVenue || null,
      lat: geo?.lat ?? null,
      lng: geo?.lng ?? null,
      createdById: userId,
    },
    select: { id: true, slug: true },
  });
  return created;
}

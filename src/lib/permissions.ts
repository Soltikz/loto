/** Seules les annonces saisies sur le site et pas encore commencées sont modifiables (auteur ou administrateur). */
export function canEditEvent(
  event: { source: string; createdById: string | null; startsAt: Date },
  user: { id: string; role: string },
): boolean {
  if (event.source !== "community" || event.startsAt.getTime() < Date.now()) return false;
  return user.role === "ADMIN" || event.createdById === user.id;
}

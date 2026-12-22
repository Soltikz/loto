import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";

/** Redirige vers /connexion si l'utilisateur n'est pas connecté. */
export async function requireUser(returnTo: string) {
  const session = await auth();
  if (!session?.user?.id) redirect(`/connexion?callbackUrl=${encodeURIComponent(returnTo)}`);
  return session.user;
}

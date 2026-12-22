import { prisma } from "@/lib/prisma";

export type GoogleProfile = {
  sub?: string | null;
  email?: string | null;
  email_verified?: boolean | null;
  name?: string | null;
  given_name?: string | null;
  family_name?: string | null;
};

/**
 * Pseudo public à partir du profil Google : « Prénom N. » plutôt que le nom complet
 * (les avis sont publiés sous ce pseudo).
 */
export function pseudoFromGoogle(p: GoogleProfile): string {
  const given = p.given_name?.trim();
  const family = p.family_name?.trim();
  const base = given ? (family ? `${given} ${family.charAt(0).toUpperCase()}.` : given) : p.name?.trim() || p.email?.split("@")[0] || "Joueur";
  return base.slice(0, 40);
}

function isAdminEmail(email: string): boolean {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .includes(email);
}

/**
 * Retrouve, relie ou crée le compte correspondant à une connexion Google.
 * - déjà relié (même identifiant Google) → ce compte ;
 * - même email qu'un compte existant → on le relie à Google (Google a vérifié l'adresse) ;
 * - sinon → nouveau compte, email considéré comme confirmé, sans mot de passe.
 */
export async function findOrCreateGoogleUser(profile: GoogleProfile) {
  const googleId = profile.sub;
  const email = profile.email?.trim().toLowerCase();
  if (!googleId || !email || profile.email_verified !== true) {
    throw new Error("Profil Google incomplet ou email non vérifié");
  }

  const linked = await prisma.user.findUnique({ where: { googleId } });
  if (linked) return linked;

  let byEmail = await prisma.user.findUnique({ where: { email } });
  // Compte jamais confirmé : rien ne prouve que son créateur possédait l'adresse (il a pu choisir
  // le mot de passe à la place du vrai propriétaire). On le supprime, ce qui invalide aussi ses
  // sessions. Sans email confirmé, il n'a pu publier ni avis ni annonce.
  if (byEmail && !byEmail.emailVerified) {
    await prisma.user.delete({ where: { id: byEmail.id } });
    byEmail = null;
  }
  if (byEmail) {
    return prisma.user.update({
      where: { id: byEmail.id },
      data: {
        googleId,
        ...(isAdminEmail(email) && byEmail.role !== "ADMIN" ? { role: "ADMIN" } : {}),
      },
    });
  }

  return prisma.user.create({
    data: {
      name: pseudoFromGoogle(profile),
      email,
      googleId,
      passwordHash: null,
      emailVerified: new Date(),
      role: isAdminEmail(email) ? "ADMIN" : "USER",
    },
  });
}

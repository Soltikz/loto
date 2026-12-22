import NextAuth, { CredentialsSignin, type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { findOrCreateGoogleUser, type GoogleProfile } from "@/lib/google-user";
import { prisma } from "@/lib/prisma";
import { rateLimit, resetRateLimit } from "@/lib/rate-limit";

declare module "next-auth" {
  interface Session {
    user: { id: string; role: string } & DefaultSession["user"];
  }
}

/** Erreur dédiée : trop de tentatives de connexion pour cet email. */
export class TooManyAttempts extends CredentialsSignin {
  code = "too_many_attempts";
}

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

/** Connexion Google disponible seulement si AUTH_GOOGLE_ID et AUTH_GOOGLE_SECRET sont renseignés. */
export const googleEnabled = !!(process.env.AUTH_GOOGLE_ID?.trim() && process.env.AUTH_GOOGLE_SECRET?.trim());

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/connexion", error: "/connexion" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const email = parsed.data.email.toLowerCase();
        // Anti force brute : 8 essais par email toutes les 15 minutes.
        const key = `login:${email}`;
        if (!await rateLimit(key, 8, 15 * 60_000)) throw new TooManyAttempts();

        let user = await prisma.user.findUnique({ where: { email } });
        // Compte créé via Google : pas de mot de passe (il peut en définir un via « mot de passe oublié »).
        if (!user?.passwordHash) return null;
        const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!ok) return null;
        await resetRateLimit(key);
        // Promotion automatique des adresses listées dans ADMIN_EMAILS.
        const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase());
        if (user.role !== "ADMIN" && admins.includes(email)) {
          user = await prisma.user.update({ where: { id: user.id }, data: { role: "ADMIN" } });
        }
        return { id: user.id, name: user.name, email: user.email, role: user.role };
      },
    }),
    ...(googleEnabled
      ? [
          Google({
            // Laisse choisir le compte Google à chaque fois (utile sur un ordinateur partagé).
            authorization: { params: { prompt: "select_account" } },
          }),
        ]
      : []),
  ],
  callbacks: {
    signIn({ account, profile }) {
      // Refuse un compte Google dont l'adresse n'est pas vérifiée par Google.
      if (account?.provider === "google") return profile?.email_verified === true;
      return true;
    },
    async jwt({ token, user, account, profile }) {
      if (account?.provider === "google" && profile) {
        // Première connexion de la session : on rattache au compte du site (créé ou relié).
        const dbUser = await findOrCreateGoogleUser(profile as GoogleProfile);
        token.sub = dbUser.id;
        token.name = dbUser.name;
        token.email = dbUser.email;
        token.role = dbUser.role;
        return token;
      }
      if (user?.id) {
        token.sub = user.id;
        token.role = (user as { role?: string }).role ?? "USER";
        return token;
      }
      // Sessions déjà ouvertes : un compte supprimé est déconnecté, rôle et pseudo restent à jour.
      if (token.sub) {
        const current = await prisma.user.findUnique({ where: { id: token.sub }, select: { name: true, role: true } });
        if (!current) return null;
        token.name = current.name;
        token.role = current.role;
      }
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      session.user.role = (token.role as string) ?? "USER";
      return session;
    },
  },
});

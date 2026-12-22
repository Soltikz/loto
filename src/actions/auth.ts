"use server";

import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AuthError } from "next-auth";
import { z } from "zod";
import { auth, googleEnabled, signIn, signOut } from "@/auth";
import { resetPasswordEmail } from "@/lib/email-templates";
import { sendMail } from "@/lib/mail";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { checkVerificationCode, MAX_CODE_ATTEMPTS, sendVerificationCode, sha256, siteUrl } from "@/lib/verification";

export type AuthState =
  | { error?: string; success?: string; fieldErrors?: Record<string, string[] | undefined> }
  | undefined;

function safeRedirect(v: FormDataEntryValue | null): string {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
}

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

async function doSignIn(email: string, password: string, redirectTo: string): Promise<AuthState> {
  try {
    await signIn("credentials", { email, password, redirectTo });
  } catch (e) {
    if (e instanceof AuthError) {
      const code = (e as AuthError & { code?: string }).code;
      if (code === "too_many_attempts")
        return { error: "Trop de tentatives de connexion. Patientez 15 minutes ou réinitialisez votre mot de passe." };
      return { error: "Email ou mot de passe incorrect." };
    }
    throw e; // la redirection de Next passe par une exception
  }
}

/** Page de saisie du code, avec la page à rejoindre ensuite. */
const confirmUrl = (next: string) => `/confirmer-email${next && next !== "/" ? `?suite=${encodeURIComponent(next)}` : ""}`;

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (!await rateLimit(`login-ip:${await clientIp()}`, 30, 15 * 60_000)) {
    return { error: "Trop de tentatives depuis cette connexion. Réessayez dans 15 minutes." };
  }
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const next = safeRedirect(formData.get("callbackUrl"));
  // Compte pas encore confirmé : après connexion, direction la saisie du code.
  const user = await prisma.user.findUnique({ where: { email }, select: { emailVerified: true } });
  return doSignIn(email, String(formData.get("password") ?? ""), user && !user.emailVerified ? confirmUrl(next) : next);
}

/** Mot de passe : 8 caractères minimum dont au moins un caractère spécial (ni lettre, ni chiffre, ni espace). */
const password = z
  .string()
  .min(8, "8 caractères minimum")
  .max(200, "200 caractères maximum")
  .regex(/[^\p{L}\p{N}\s]/u, "Ajoutez au moins un caractère spécial (! ? @ # $ % & * …)");

const registerSchema = z.object({
  name: z.string().trim().min(2, "Pseudo trop court").max(40, "Pseudo trop long"),
  email: z.string().trim().toLowerCase().email("Email invalide"),
  password,
});

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (!await rateLimit(`register:${await clientIp()}`, 5, 60 * 60_000)) {
    return { error: "Trop d'inscriptions depuis cette connexion. Réessayez plus tard." };
  }
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const { name, email, password: pwd } = parsed.data;
  if (await prisma.user.findUnique({ where: { email } })) {
    return { fieldErrors: { email: ["Un compte existe déjà avec cet email : connectez-vous (ou utilisez « Continuer avec Google » / « Mot de passe oublié »)."] } };
  }
  const user = await prisma.user.create({
    data: { name, email, passwordHash: await bcrypt.hash(pwd, 10), role: isAdminEmail(email) ? "ADMIN" : "USER" },
  });
  // Code de confirmation envoyé dès la création, puis page de saisie du code.
  await sendVerificationCode(user);
  return doSignIn(email, pwd, confirmUrl(safeRedirect(formData.get("callbackUrl"))));
}

export async function logoutAction() {
  await signOut({ redirectTo: "/" });
}

/** Les adresses listées dans ADMIN_EMAILS (séparées par des virgules) ont le rôle administrateur. */
function isAdminEmail(email: string): boolean {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase());
}

/* ------------------------------------------------------------------ */
/* Mot de passe oublié                                                  */
/* ------------------------------------------------------------------ */

const RESET_TTL_MS = 60 * 60_000; // 1 heure

export async function requestPasswordResetAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!z.string().email().safeParse(email).success) return { fieldErrors: { email: ["Email invalide"] } };
  if (!await rateLimit(`reset:${email}`, 3, 60 * 60_000) || !await rateLimit(`reset-ip:${await clientIp()}`, 10, 60 * 60_000)) {
    return { error: "Trop de demandes. Réessayez dans une heure." };
  }

  // Même réponse que le compte existe ou non (ne révèle pas les emails inscrits).
  const done: AuthState = {
    success: "Si un compte existe avec cet email, vous allez recevoir un lien de réinitialisation (valable 1 heure).",
  };
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return done;

  const token = randomBytes(32).toString("base64url");
  await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });
  await prisma.passwordResetToken.create({
    data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + RESET_TTL_MS) },
  });

  const link = `${await siteUrl()}/reinitialiser-mot-de-passe?jeton=${token}`;
  await sendMail({ to: user.email, ...resetPasswordEmail({ name: user.name, link }) });
  return done;
}

const resetSchema = z
  .object({ token: z.string().min(20), password, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { message: "Les mots de passe ne correspondent pas", path: ["confirm"] });

export async function resetPasswordAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = resetSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: sha256(parsed.data.token) },
    include: { user: true },
  });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return { error: "Ce lien n'est plus valable. Faites une nouvelle demande de réinitialisation." };
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      // Avoir reçu le lien prouve la possession de l'adresse : on la considère confirmée.
      data: { passwordHash: await bcrypt.hash(parsed.data.password, 10), emailVerified: record.user.emailVerified ?? new Date() },
    }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ]);
  return doSignIn(record.user.email, parsed.data.password, "/");
}

/* ------------------------------------------------------------------ */
/* Confirmation de l'email                                             */
/* ------------------------------------------------------------------ */

export type ResendState = { ok?: boolean; error?: string } | undefined;

/** Envoie un nouveau code à l'utilisateur connecté (remplace le précédent). */
export async function resendVerificationAction(): Promise<ResendState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Vous n'êtes pas connecté." };
  if (!await rateLimit(`verify-resend:${session.user.id}`, 3, 60 * 60_000)) {
    return { error: "Code déjà renvoyé plusieurs fois : patientez une heure et vérifiez vos courriers indésirables." };
  }
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) return { error: "Compte introuvable." };
  if (user.emailVerified) return { ok: true };
  await sendVerificationCode(user);
  return { ok: true };
}

export type CodeState = { error?: string } | undefined;

/** Vérifie le code à 6 chiffres saisi par l'utilisateur connecté. */
export async function confirmEmailCodeAction(_prev: CodeState, formData: FormData): Promise<CodeState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Votre session a expiré : reconnectez-vous." };
  if (!await rateLimit(`verify-code:${session.user.id}`, 20, 60 * 60_000)) {
    return { error: "Trop d'essais. Patientez une heure." };
  }
  const code = String(formData.get("code") ?? "").replace(/\D/g, "");
  if (code.length !== 6) return { error: "Le code contient 6 chiffres." };

  const res = await checkVerificationCode(session.user.id, code);
  if (!res.ok) {
    const messages = {
      none: "Aucun code en attente : cliquez sur « Recevoir un nouveau code ».",
      expired: "Ce code a expiré. Cliquez sur « Recevoir un nouveau code ».",
      locked: `Trop d'erreurs (${MAX_CODE_ATTEMPTS} essais) : ce code est bloqué. Demandez-en un nouveau.`,
      wrong: `Code incorrect. Il vous reste ${res.remaining} essai${res.remaining === 1 ? "" : "s"}.`,
    };
    return { error: messages[res.reason] };
  }
  revalidatePath("/", "layout");
  const next = safeRedirect(formData.get("suite"));
  redirect(`${next}${next.includes("?") ? "&" : "?"}email=confirme`);
}

/* ------------------------------------------------------------------ */
/* Connexion avec Google                                                */
/* ------------------------------------------------------------------ */

export async function googleSignInAction(formData: FormData) {
  if (!googleEnabled) return;
  // Le compte est créé ou relié automatiquement (voir src/lib/google-user.ts) ; l'email est déjà vérifié par Google.
  await signIn("google", { redirectTo: safeRedirect(formData.get("callbackUrl")) });
}

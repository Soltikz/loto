import "server-only";
import { createHash, createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { verificationCodeEmail } from "@/lib/email-templates";
import { sendMail } from "@/lib/mail";
import { prisma } from "@/lib/prisma";

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export const CODE_TTL_MINUTES = 15;
export const MAX_CODE_ATTEMPTS = 5;

/** Adresse publique du site (AUTH_URL, sinon déduite de la requête). */
export async function siteUrl(): Promise<string> {
  if (process.env.AUTH_URL) return process.env.AUTH_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * Empreinte du code : HMAC avec le secret du site et l'identifiant du compte.
 * Un code à 6 chiffres n'ayant qu'un million de valeurs, un simple SHA-256 serait
 * réversible en une seconde si la base fuitait ; le HMAC l'empêche.
 */
function hashCode(userId: string, code: string): string {
  const secret = process.env.AUTH_SECRET ?? "dev-secret";
  return createHmac("sha256", secret).update(`${userId}:${code}`).digest("hex");
}

/** Génère un nouveau code à 6 chiffres (remplace le précédent) et l'envoie par email. */
export async function sendVerificationCode(user: { id: string; name: string; email: string }) {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const data = {
    codeHash: hashCode(user.id, code),
    attempts: 0,
    expiresAt: new Date(Date.now() + CODE_TTL_MINUTES * 60_000),
  };
  await prisma.emailVerificationToken.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...data },
    update: data,
  });
  return sendMail({ to: user.email, ...verificationCodeEmail({ name: user.name, code, minutes: CODE_TTL_MINUTES }) });
}

export type CodeCheck =
  | { ok: true }
  | { ok: false; reason: "none" | "expired" | "locked" | "wrong"; remaining?: number };

/** Vérifie le code saisi par l'utilisateur ; confirme l'adresse si le code est bon. */
export async function checkVerificationCode(userId: string, input: string): Promise<CodeCheck> {
  const code = input.replace(/\D/g, "");
  const record = await prisma.emailVerificationToken.findUnique({ where: { userId } });
  if (!record) return { ok: false, reason: "none" };
  if (record.expiresAt < new Date()) return { ok: false, reason: "expired" };
  if (record.attempts >= MAX_CODE_ATTEMPTS) return { ok: false, reason: "locked" };

  const expected = Buffer.from(record.codeHash, "hex");
  const given = Buffer.from(hashCode(userId, code), "hex");
  const good = code.length === 6 && expected.length === given.length && timingSafeEqual(expected, given);

  if (!good) {
    const { attempts } = await prisma.emailVerificationToken.update({
      where: { userId },
      data: { attempts: { increment: 1 } },
    });
    const remaining = Math.max(0, MAX_CODE_ATTEMPTS - attempts);
    return remaining ? { ok: false, reason: "wrong", remaining } : { ok: false, reason: "locked" };
  }

  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { emailVerified: new Date() } }),
    prisma.emailVerificationToken.delete({ where: { userId } }),
  ]);
  return { ok: true };
}

export const NOT_VERIFIED_MESSAGE =
  "Confirmez d'abord votre adresse email avec le code à 6 chiffres reçu par email (page « Confirmer mon email »).";

/** Vérifie en base (et non dans la session, qui peut dater d'avant la confirmation) que l'email est confirmé. */
export async function isEmailVerified(userId: string): Promise<boolean> {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { emailVerified: true } });
  return !!u?.emailVerified;
}

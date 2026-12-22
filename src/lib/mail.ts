import nodemailer from "nodemailer";

/**
 * Envoi d'emails transactionnels (réinitialisation de mot de passe…).
 *
 * Configuration recommandée (Brevo, ou tout autre SMTP) dans .env :
 *   SMTP_HOST="smtp-relay.brevo.com"
 *   SMTP_PORT="587"                 # 587 = STARTTLS, 465 = SSL
 *   SMTP_USER="xxxx@smtp-brevo.com" # « Login » affiché dans Brevo > SMTP & API
 *   SMTP_PASS="xsmtpsib-…"          # une CLÉ SMTP (pas une clé API)
 *   MAIL_FROM="LotoAvis <contact@votre-domaine.fr>"  # expéditeur validé dans Brevo
 *
 * Alternative : SMTP_URL (une seule URL). Sans configuration (développement),
 * l'email est simplement affiché dans la console du serveur.
 */
function transport() {
  const host = process.env.SMTP_HOST?.trim();
  if (host) {
    const port = Number(process.env.SMTP_PORT || 587);
    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465, // 587 / 2525 : STARTTLS négocié automatiquement
      auth: { user: process.env.SMTP_USER?.trim(), pass: process.env.SMTP_PASS?.trim() },
    });
  }
  const url = process.env.SMTP_URL?.trim();
  return url ? nodemailer.createTransport(url) : null;
}

export function mailConfigured(): boolean {
  return !!(process.env.SMTP_HOST?.trim() || process.env.SMTP_URL?.trim());
}

export async function sendMail({ to, subject, text, html }: { to: string; subject: string; text: string; html?: string }) {
  const t = transport();
  if (!t) {
    console.info(`\n📧 [email non envoyé : SMTP non configuré]\nÀ : ${to}\nObjet : ${subject}\n\n${text}\n`);
    return { sent: false };
  }
  try {
    await t.sendMail({ from: process.env.MAIL_FROM || "LotoAvis <no-reply@localhost>", to, subject, text, html });
    return { sent: true };
  } catch (e) {
    // On ne bloque pas l'utilisateur, mais l'erreur doit rester visible dans les journaux du serveur.
    console.error(`📧 Échec d'envoi à ${to} : ${(e as Error).message}`);
    return { sent: false };
  }
}

/** Vérifie la connexion et l'authentification au serveur SMTP. */
export async function verifyMail(): Promise<void> {
  const t = transport();
  if (!t) throw new Error("SMTP non configuré (SMTP_HOST ou SMTP_URL absent de .env).");
  await t.verify();
}

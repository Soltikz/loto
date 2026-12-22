/**
 * Teste la configuration email (Brevo ou autre SMTP).
 *
 *   npm run mail:test -- votre@adresse.fr            (email de test simple)
 *   npm run mail:test -- votre@adresse.fr --modeles  (les 2 vrais emails : confirmation + mot de passe oublié)
 */
import { resetPasswordEmail, verificationCodeEmail } from "../src/lib/email-templates";
import { mailConfigured, sendMail, verifyMail } from "../src/lib/mail";

async function main() {
  const to = process.argv.slice(2).find((a) => !a.startsWith("--"));
  if (!to || !to.includes("@")) {
    console.error("Usage : npm run mail:test -- votre@adresse.fr");
    process.exit(1);
  }
  if (!mailConfigured()) {
    console.error("❌ SMTP non configuré : renseignez SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS et MAIL_FROM dans .env.");
    process.exit(1);
  }
  // Champs manquants : message explicite plutôt que l'erreur technique « Missing credentials ».
  const missing = ["SMTP_USER", "SMTP_PASS", "MAIL_FROM"].filter((k) => process.env.SMTP_HOST && !process.env[k]?.trim());
  if (missing.length) {
    console.error(`❌ Valeur(s) vide(s) dans le fichier .env : ${missing.join(", ")}`);
    if (missing.includes("SMTP_USER"))
      console.error("   → SMTP_USER = le « Login » affiché dans Brevo > Paramètres > SMTP & API (ex : 1a2b3c001@smtp-brevo.com).");
    if (missing.includes("MAIL_FROM"))
      console.error("   → MAIL_FROM = un expéditeur validé dans Brevo > Expéditeurs (ex : LotoAvis <vous@gmail.com>).");
    console.error("   (Attention : c'est le fichier .env qu'il faut remplir, pas .env.example.)");
    process.exit(1);
  }

  console.log(`Connexion à ${process.env.SMTP_HOST ?? "SMTP_URL"}:${process.env.SMTP_PORT ?? ""} …`);
  try {
    await verifyMail();
    console.log("✓ Connexion et identifiants acceptés");
  } catch (e) {
    const msg = (e as Error).message;
    console.error(`❌ ${msg}`);
    if (/535|auth/i.test(msg))
      console.error(
        "   → Vérifiez SMTP_USER (le « Login » de Brevo > SMTP & API) et SMTP_PASS (une clé SMTP, pas une clé API).",
      );
    if (/ETIMEDOUT|ECONNREFUSED|ENOTFOUND/i.test(msg))
      console.error("   → Le port est peut-être bloqué par votre réseau : essayez SMTP_PORT=2525 ou 465.");
    process.exit(1);
  }

  // --modeles : envoie les vrais modèles (confirmation d'email + mot de passe oublié) avec un lien de démonstration.
  const demoLink = `${process.env.AUTH_URL || "http://localhost:3000"}/?demo=lien-de-test`;
  const messages = process.argv.includes("--modeles")
    ? [
        { ...verificationCodeEmail({ name: "Lucas", code: "482913", minutes: 15 }), subject: "[Test] 482913 est votre code de confirmation LotoAvis" },
        { ...resetPasswordEmail({ name: "Lucas", link: demoLink }), subject: "[Test] Réinitialisation de votre mot de passe LotoAvis" },
      ]
    : [
        {
          subject: "Test d'envoi LotoAvis",
          text: "Bonjour,\n\nCet email confirme que l'envoi d'emails de LotoAvis fonctionne.\n\nL'équipe LotoAvis",
        },
      ];

  for (const m of messages) {
    const res = await sendMail({ to, ...m });
    if (!res.sent) {
      console.error("❌ Envoi refusé (voir l'erreur ci-dessus). Si l'expéditeur est en cause, validez MAIL_FROM dans Brevo > Expéditeurs.");
      process.exit(1);
    }
    console.log(`✓ « ${m.subject} » envoyé à ${to}`);
  }
  console.log("Pensez à regarder aussi dans les courriers indésirables.");
}

main();

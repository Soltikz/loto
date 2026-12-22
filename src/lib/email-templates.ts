/**
 * Modèles des emails transactionnels (HTML + version texte).
 * HTML « à l'ancienne » (tableaux + styles en ligne) : c'est ce que les messageries
 * (Gmail, Outlook, Apple Mail…) affichent le plus fidèlement.
 */

export type EmailContent = { subject: string; text: string; html: string };

const BRAND = "#4f46e5";
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Cadre commun : logo, carte blanche, pied de page. `main` = contenu central (bouton ou code). */
function layout({
  preheader,
  title,
  intro,
  main,
  validity,
  extra = "",
  footnote,
}: {
  preheader: string;
  title: string;
  intro: string;
  main: string;
  validity: string;
  extra?: string;
  footnote: string;
}): string {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${esc(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:Segoe UI,Helvetica,Arial,sans-serif;color:#0f172a;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;">
  <tr><td align="center" style="padding:32px 16px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
      <tr><td align="center" style="padding-bottom:20px;">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr>
          <td style="width:36px;height:36px;border-radius:18px;background:${BRAND};color:#fff;font-weight:800;font-size:14px;text-align:center;line-height:36px;border:2px solid #fcd34d;">90</td>
          <td style="padding-left:10px;font-size:20px;font-weight:800;color:#0f172a;">Loto<span style="color:${BRAND};">Avis</span></td>
        </tr></table>
      </td></tr>
      <tr><td style="background:#ffffff;border-radius:16px;border:1px solid #e2e8f0;padding:32px 28px;">
        <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#0f172a;">${esc(title)}</h1>
        <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#334155;">${intro}</p>
        ${main}
        <p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#64748b;">${esc(validity)}</p>
        ${extra}
      </td></tr>
      <tr><td style="padding:20px 8px 0;font-size:12px;line-height:1.5;color:#94a3b8;text-align:center;">
        ${esc(footnote)}<br>LotoAvis — l'agenda des lotos et les avis des joueurs.
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

function button(label: string, link: string): string {
  const l = esc(link);
  return `<table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr><td align="center">
          <a href="${l}" style="display:inline-block;background:${BRAND};color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;padding:14px 28px;border-radius:12px;">${esc(label)}</a>
        </td></tr></table>`;
}

function linkFallback(link: string): string {
  const l = esc(link);
  return `<p style="margin:16px 0 0;font-size:12px;line-height:1.5;color:#94a3b8;">Le bouton ne fonctionne pas ? Copiez ce lien dans votre navigateur :<br><a href="${l}" style="color:${BRAND};word-break:break-all;">${l}</a></p>`;
}

/** Code à 6 chiffres affiché en grand (« 482 913 »), facile à lire et à recopier. */
function codeBlock(code: string): string {
  const spaced = `${code.slice(0, 3)} ${code.slice(3)}`;
  return `<table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr><td align="center">
          <div style="display:inline-block;background:#eef2ff;border:2px dashed #a5b4fc;border-radius:14px;padding:16px 28px;font-family:Consolas,Menlo,monospace;font-size:34px;font-weight:800;letter-spacing:8px;color:#312e81;">${esc(spaced)}</div>
        </td></tr></table>`;
}

export function verificationCodeEmail({ name, code, minutes }: { name: string; code: string; minutes: number }): EmailContent {
  const subject = `${code} est votre code de confirmation LotoAvis`;
  const text =
    `Bonjour ${name},\n\n` +
    `Bienvenue sur LotoAvis ! Voici votre code de confirmation :\n\n    ${code}\n\n` +
    `Saisissez-le sur la page « Confirmer mon email » du site. Il est valable ${minutes} minutes.\n\n` +
    `Si vous n'avez pas créé de compte, ignorez simplement cet email.\n\nL'équipe LotoAvis`;
  const html = layout({
    preheader: `Votre code : ${code} (valable ${minutes} minutes).`,
    title: `Bienvenue ${name} !`,
    intro:
      "Merci de rejoindre LotoAvis. Pour activer votre compte et pouvoir <strong>publier vos avis</strong>, saisissez ce code sur le site :",
    main: codeBlock(code),
    validity: `Ce code est valable ${minutes} minutes. Ne le communiquez à personne : l'équipe LotoAvis ne vous le demandera jamais.`,
    footnote: "Vous n'avez pas créé de compte ? Ignorez cet email, aucun compte ne sera activé.",
  });
  return { subject, text, html };
}

export function resetPasswordEmail({ name, link }: { name: string; link: string }): EmailContent {
  const subject = "Réinitialisation de votre mot de passe LotoAvis";
  const text =
    `Bonjour ${name},\n\n` +
    `Pour choisir un nouveau mot de passe, ouvrez ce lien (valable 1 heure) :\n${link}\n\n` +
    `Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet email : votre mot de passe actuel reste valable.\n\nL'équipe LotoAvis`;
  const html = layout({
    preheader: "Choisissez un nouveau mot de passe (lien valable 1 heure).",
    title: "Mot de passe oublié ?",
    intro: `Bonjour ${esc(name)}, nous avons reçu une demande de réinitialisation du mot de passe de votre compte LotoAvis. Cliquez sur le bouton pour en choisir un nouveau :`,
    main: button("Choisir un nouveau mot de passe", link),
    validity: "Ce lien est valable 1 heure et ne peut servir qu'une fois.",
    extra: linkFallback(link),
    footnote:
      "Vous n'avez rien demandé ? Ignorez cet email : votre mot de passe actuel reste valable et personne ne peut le modifier sans ce lien.",
  });
  return { subject, text, html };
}

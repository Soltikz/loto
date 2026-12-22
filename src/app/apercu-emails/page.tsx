import { notFound } from "next/navigation";
import { resetPasswordEmail, verificationCodeEmail } from "@/lib/email-templates";

export const metadata = { title: "Aperçu des emails", robots: { index: false } };

/** Aperçu des emails envoyés par le site — disponible uniquement en développement. */
export default function ApercuEmailsPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const demo = "http://localhost:3000/exemple?jeton=Ab12Cd34Ef56Gh78Ij90Kl12Mn34Op56";
  const emails = [
    { label: "Code de confirmation (envoyé à l'inscription)", ...verificationCodeEmail({ name: "Lucas", code: "482913", minutes: 15 }) },
    { label: "Mot de passe oublié", ...resetPasswordEmail({ name: "Lucas", link: demo }) },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold">Aperçu des emails</h1>
        <p className="mt-1 text-sm text-slate-600">
          Page visible uniquement en développement. Le rendu exact peut varier légèrement selon la messagerie (Gmail,
          Outlook…).
        </p>
      </div>
      {emails.map((e) => (
        <section key={e.subject} className="space-y-3">
          <h2 className="text-lg font-bold">{e.label}</h2>
          <div className="card overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-sm">
              <span className="text-slate-500">Objet :</span> <strong>{e.subject}</strong>
            </div>
            <iframe title={e.subject} srcDoc={e.html} className="h-[620px] w-full bg-white" />
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer font-medium text-slate-600">Version texte (messageries sans HTML)</summary>
            <pre className="mt-2 rounded-xl bg-slate-900 p-4 text-xs whitespace-pre-wrap text-slate-100">{e.text}</pre>
          </details>
        </section>
      ))}
    </div>
  );
}

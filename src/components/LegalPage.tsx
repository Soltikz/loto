/** Mise en page commune aux pages légales. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-extrabold">{title}</h1>
      <p className="mt-1 text-sm text-slate-500">Dernière mise à jour : {updated}</p>
      <div className="card mt-6 space-y-5 p-5 text-[15px] leading-relaxed text-slate-700 sm:p-8 [&_h2]:mt-2 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-slate-900 [&_li]:ml-5 [&_li]:list-disc [&_a]:font-semibold [&_a]:text-brand-700">
        {children}
      </div>
    </article>
  );
}

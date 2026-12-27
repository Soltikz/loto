import { ViewTabs } from "@/components/ViewTabs";

/** Blocs gris animés affichés pendant le chargement d'une page. */

function Bar({ className = "" }: { className?: string }) {
  return <div className={`squelette rounded-lg bg-slate-200 ${className}`} />;
}

export function CardSkeleton() {
  return (
    <div className="card flex gap-3 p-4">
      <Bar className="h-20 w-14 shrink-0 rounded-xl" />
      <div className="flex-1 space-y-2 py-1">
        <Bar className="h-4 w-3/4" />
        <Bar className="h-3 w-1/2" />
        <Bar className="h-3 w-2/3" />
        <Bar className="h-3 w-1/3" />
      </div>
    </div>
  );
}

export function ListPageSkeleton({
  title,
  columns = 1,
  tabs,
}: {
  title?: string;
  columns?: 1 | 2;
  /** Onglet actif : la barre reste en place pendant le chargement, et sa pastille poursuit son trajet. */
  tabs?: React.ComponentProps<typeof ViewTabs>["current"];
}) {
  return (
    <div aria-busy="true" aria-label="Chargement…">
      {title ? <h1 className="mb-3 text-2xl font-extrabold text-slate-300">{title}</h1> : <Bar className="mb-4 h-7 w-48" />}
      {tabs ? (
        <div inert>
          <ViewTabs current={tabs} />
        </div>
      ) : (
        <Bar className="mb-4 h-11 w-full rounded-2xl" />
      )}
      <div className="card mb-4 space-y-3 p-4">
        <Bar className="h-11 w-full rounded-xl" />
        <Bar className="h-4 w-32" />
      </div>
      <div className={`grid gap-3 ${columns === 2 ? "md:grid-cols-2" : ""}`}>
        {Array.from({ length: 6 }, (_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Chargement…">
      <div className="card space-y-3 p-6">
        <Bar className="h-4 w-24" />
        <Bar className="h-7 w-2/3" />
        <Bar className="h-4 w-1/2" />
        <div className="grid gap-2 pt-2 sm:grid-cols-2">
          <Bar className="h-5" />
          <Bar className="h-5" />
          <Bar className="h-5" />
          <Bar className="h-5" />
        </div>
      </div>
      <div className="card space-y-2 p-4">
        <Bar className="h-4 w-32" />
        <Bar className="h-6 w-1/2" />
      </div>
      <Bar className="h-64 w-full rounded-2xl" />
    </div>
  );
}

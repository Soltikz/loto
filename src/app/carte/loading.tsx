export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Chargement…">
      <h1 className="mb-3 text-2xl font-extrabold text-slate-300">Carte des lotos</h1>
      <div className="mb-4 h-11 w-full animate-pulse rounded-2xl bg-slate-200" />
      <div className="mb-4 h-24 w-full animate-pulse rounded-2xl bg-slate-200" />
      <div className="grid h-[65vh] min-h-96 animate-pulse place-items-center rounded-2xl bg-slate-200 text-sm text-slate-500">
        Chargement de la carte…
      </div>
    </div>
  );
}

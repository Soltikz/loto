import Link from "next/link";
import { CalendarPlus, ChevronRight, MessageSquarePlus } from "lucide-react";

export const metadata = { title: "Contribuer" };

export default function AjouterPage() {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-extrabold">Contribuer</h1>
      <p className="mt-1 mb-6 text-sm text-slate-600">Que souhaitez-vous partager avec la communauté ?</p>
      <div className="grid grid-cols-1 gap-3">
        <Link href="/avis/nouveau" className="card flex items-center gap-4 p-4 transition hover:shadow-md">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-amber-100 text-amber-700">
            <MessageSquarePlus size={24} />
          </span>
          <span className="flex-1">
            <span className="block font-bold">Noter un loto</span>
            <span className="text-sm text-slate-600">
              Organisation, ambiance, lots, buvette, confort : donnez votre avis sur un loto passé.
            </span>
          </span>
          <ChevronRight className="text-slate-400" />
        </Link>
        <Link href="/lotos/nouveau" className="card flex items-center gap-4 p-4 transition hover:shadow-md">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-100 text-brand-700">
            <CalendarPlus size={24} />
          </span>
          <span className="flex-1">
            <span className="block font-bold">Annoncer un loto</span>
            <span className="text-sm text-slate-600">Publiez une date à venir dans l&apos;agenda et sur la carte.</span>
          </span>
          <ChevronRight className="text-slate-400" />
        </Link>
      </div>
      <p className="mt-4 text-xs text-slate-500">
        L&apos;organisateur n&apos;existe pas encore ? Vous pourrez le créer directement depuis le formulaire.
      </p>
    </div>
  );
}

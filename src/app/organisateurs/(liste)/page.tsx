import Link from "next/link";
import { MessageSquarePlus } from "lucide-react";
import { FilterBar } from "@/components/FilterBar";
import { LoadMore, PAGE_SIZE, parsePage } from "@/components/LoadMore";
import { OrganizerCard } from "@/components/OrganizerCard";
import { EmptyState } from "@/components/ui";
import { toQuery, ViewTabs } from "@/components/ViewTabs";
import { getOrganizers, parseFilters } from "@/lib/queries";
import { getDeviceZone } from "@/lib/position";

export const metadata = { title: "Organisateurs & avis" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function OrganisateursPage({ searchParams }: Props) {
  const sp = await searchParams;
  const filters = parseFilters(sp, "note", await getDeviceZone());
  const page = parsePage(sp);
  const { organizers: all, center, total } = await getOrganizers(filters);
  const organizers = all.slice(0, page * PAGE_SIZE);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold">Organisateurs & avis</h1>
        <Link href="/avis/nouveau" className="btn-secondary py-2! text-xs sm:text-sm">
          <MessageSquarePlus size={16} /> Noter
        </Link>
      </div>
      <ViewTabs current="organisateurs" query={toQuery(sp)} />
      <FilterBar
        action="/organisateurs"
        filters={filters}
        center={center}
        total={total}
        noun={["organisateur", "organisateurs"]}
      />

      {organizers.length === 0 ? (
        <EmptyState title="Aucun organisateur trouvé">
          Vous connaissez une association qui organise des lotos ?{" "}
          <Link href="/avis/nouveau" className="font-semibold text-brand-700">
            Ajoutez-la avec votre avis
          </Link>
          .
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {organizers.map((o) => (
            <OrganizerCard key={o.id} organizer={o} />
          ))}
        </div>
      )}
      <LoadMore
        pathname="/organisateurs"
        searchParams={sp}
        page={page}
        shown={organizers.length}
        total={total}
        noun="organisateurs"
      />
    </div>
  );
}

import Link from "next/link";
import { EventCard } from "@/components/EventCard";
import { FilterBar } from "@/components/FilterBar";
import { LoadMore, PAGE_SIZE, parsePage } from "@/components/LoadMore";
import { EmptyState } from "@/components/ui";
import { getDeviceZone } from "@/lib/position";
import { getUpcomingEvents, parseFilters, PAST_DAYS } from "@/lib/queries";

export const metadata = { title: "Lotos récents à noter" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function PastLotosPage({ searchParams }: Props) {
  const sp = await searchParams;
  const filters = parseFilters(sp, "date", await getDeviceZone());
  const page = parsePage(sp);
  const { events, center, total } = await getUpcomingEvents(filters, page * PAGE_SIZE, { past: true });

  return (
    <div>
      <h1 className="text-2xl font-extrabold">Lotos récents à noter</h1>
      <p className="mt-1 mb-4 text-sm text-slate-600">
        Les lotos des {PAST_DAYS} derniers jours. Ouvrez celui auquel vous avez participé, puis « Noter ce loto ».
      </p>
      <FilterBar action="/lotos/passes" filters={filters} center={center} total={total} noun={["loto passé", "lotos passés"]} />
      {events.length === 0 ? (
        <EmptyState title="Aucun loto récent ne correspond">
          Élargissez la recherche, ou{" "}
          <Link href="/avis/nouveau" className="font-semibold text-brand-700">
            notez directement un organisateur
          </Link>
          .
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {events.map((e) => (
            <EventCard key={e.id} event={e} />
          ))}
        </div>
      )}
      <LoadMore pathname="/lotos/passes" searchParams={sp} page={page} shown={events.length} total={total} noun="lotos" />
    </div>
  );
}

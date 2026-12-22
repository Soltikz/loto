import Link from "next/link";
import { CalendarPlus } from "lucide-react";
import { EventCard } from "@/components/EventCard";
import { LoadMore, PAGE_SIZE, parsePage } from "@/components/LoadMore";
import { FilterBar } from "@/components/FilterBar";
import { EmptyState } from "@/components/ui";
import { toQuery, ViewTabs } from "@/components/ViewTabs";
import { formatDateLong } from "@/lib/format";
import { getUpcomingEvents, parseFilters, type UpcomingEvent } from "@/lib/queries";
import { getDeviceZone } from "@/lib/position";

export const metadata = { title: "Prochains lotos" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Regroupe les événements par jour (uniquement pour le tri chronologique). */
function groupByDay(events: UpcomingEvent[]) {
  const groups: { day: string; events: UpcomingEvent[] }[] = [];
  for (const e of events) {
    const day = formatDateLong(e.startsAt);
    const last = groups.at(-1);
    if (last?.day === day) last.events.push(e);
    else groups.push({ day, events: [e] });
  }
  return groups;
}

export default async function LotosPage({ searchParams }: Props) {
  const sp = await searchParams;
  const filters = parseFilters(sp, "date", await getDeviceZone());
  const page = parsePage(sp);
  const { events, center, total } = await getUpcomingEvents(filters, page * PAGE_SIZE);
  const chronological = filters.tri === "date";

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold">Prochains lotos</h1>
        <Link href="/lotos/nouveau" className="btn-secondary py-2! text-xs sm:text-sm">
          <CalendarPlus size={16} /> Annoncer
        </Link>
      </div>
      <ViewTabs current="lotos" query={toQuery(sp)} />
      <p className="mb-3 text-sm">
        <Link href="/lotos/passes" className="font-semibold text-brand-700">
          Vous cherchez un loto passé pour le noter ? →
        </Link>
      </p>
      <FilterBar action="/lotos" filters={filters} center={center} total={total} noun={["loto à venir", "lotos à venir"]} />

      {events.length === 0 ? (
        <EmptyState title="Aucun loto ne correspond à votre recherche">
          Élargissez le rayon ou{" "}
          <Link href="/lotos/nouveau" className="font-semibold text-brand-700">
            annoncez un loto
          </Link>
          .
        </EmptyState>
      ) : chronological ? (
        <div className="space-y-6">
          {groupByDay(events).map((g) => (
            <section key={g.day}>
              <h2 className="sticky top-14 z-10 -mx-4 mb-2 bg-slate-50/95 px-4 py-1.5 text-sm font-bold text-slate-500 uppercase backdrop-blur">
                {g.day}
              </h2>
              <div className="grid grid-cols-1 gap-3">
                {g.events.map((e) => (
                  <EventCard key={e.id} event={e} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {events.map((e) => (
            <EventCard key={e.id} event={e} />
          ))}
        </div>
      )}
      <LoadMore pathname="/lotos" searchParams={sp} page={page} shown={events.length} total={total} noun="lotos" />
    </div>
  );
}

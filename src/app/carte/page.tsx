import { FilterBar } from "@/components/FilterBar";
import { MapLegend } from "@/components/map/MapLegend";
import { MapView } from "@/components/map/MapView";
import type { MapPoint } from "@/components/map/types";
import { toQuery, ViewTabs } from "@/components/ViewTabs";
import { formatDateLong, formatTime } from "@/lib/format";
import { getOrganizers, getUpcomingEvents, parseFilters } from "@/lib/queries";
import { getDeviceZone } from "@/lib/position";
import Link from "next/link";

export const metadata = { title: "Carte des lotos" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function CartePage({ searchParams }: Props) {
  const sp = await searchParams;
  const filters = parseFilters(sp, "date", await getDeviceZone());
  const showVenues = sp.salles === "1";

  const [{ events, center, total }, orgs] = await Promise.all([
    getUpcomingEvents(filters),
    showVenues ? getOrganizers(filters) : Promise.resolve(null),
  ]);

  const points: MapPoint[] = events
    .filter((e) => e.lat != null && e.lng != null)
    .map((e) => ({
      id: e.id,
      kind: "event",
      lat: e.lat!,
      lng: e.lng!,
      title: e.title,
      subtitle: e.timeConfirmed ? `${formatDateLong(e.startsAt)} · ${formatTime(e.startsAt)}` : formatDateLong(e.startsAt),
      place: `${e.venue}, ${e.city}`,
      href: `/lotos/${e.id}`,
      organizerName: e.organizer?.name ?? "Organisateur non renseigné",
      organizerHref: e.organizer ? `/organisateurs/${e.organizer.slug}` : `/lotos/${e.id}`,
      ratingAvg: e.organizer?.ratingAvg ?? null,
      reviewCount: e.organizer?.reviewCount ?? 0,
    }));

  if (orgs) {
    for (const o of orgs.organizers) {
      if (o.lat == null || o.lng == null) continue;
      points.push({
        id: `org-${o.id}`,
        kind: "venue",
        lat: o.lat,
        lng: o.lng,
        title: o.name,
        subtitle: o.usualVenue ?? "Salle habituelle",
        place: `${o.city} (${o.postalCode})`,
        href: `/organisateurs/${o.slug}`,
        organizerName: o.name,
        organizerHref: `/organisateurs/${o.slug}`,
        ratingAvg: o.ratingAvg,
        reviewCount: o.reviewCount,
      });
    }
  }

  const base = toQuery(sp);
  const toggleHref = (on: boolean) => {
    const p = new URLSearchParams(base);
    if (on) p.set("salles", "1");
    return `/carte${p.size ? `?${p}` : ""}`;
  };

  return (
    <div>
      <h1 className="mb-3 text-2xl font-extrabold">Carte des lotos</h1>
      <ViewTabs current="carte" query={base} />
      <FilterBar action="/carte" filters={filters} center={center} total={total} noun={["loto à venir", "lotos à venir"]} />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="view-tabs inline-flex rounded-xl bg-slate-200/70 p-1 text-sm font-semibold">
          <Link
            href={toggleHref(false)}
            aria-current={showVenues ? undefined : "page"}
            className={`rounded-lg px-3 py-1.5 ${!showVenues ? "bg-white text-brand-700 shadow-sm" : "text-slate-600"}`}
          >
            Lotos à venir
          </Link>
          <Link
            href={toggleHref(true)}
            aria-current={showVenues ? "page" : undefined}
            className={`rounded-lg px-3 py-1.5 ${showVenues ? "bg-white text-brand-700 shadow-sm" : "text-slate-600"}`}
          >
            + Salles répertoriées
          </Link>
        </div>
        <MapLegend />
      </div>

      <MapView
        points={points}
        center={center ? [center.lat, center.lng] : null}
        radiusKm={center ? filters.rayon : null}
        userPosition={center?.fromDevice ? [center.lat, center.lng] : null}
        className="h-[65vh] min-h-96"
      />
    </div>
  );
}

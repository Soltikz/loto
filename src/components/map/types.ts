export type MapPoint = {
  id: string;
  kind: "event" | "venue";
  lat: number;
  lng: number;
  title: string;
  /** Ligne secondaire (date du loto, ou ville de l'organisateur) */
  subtitle: string;
  place?: string;
  href: string;
  organizerName: string;
  organizerHref: string;
  ratingAvg: number | null;
  reviewCount: number;
};

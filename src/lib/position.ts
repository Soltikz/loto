import "server-only";
import { cookies } from "next/headers";

/**
 * Zone de l'utilisateur, mémorisée sur SON appareil dans le cookie `lotoavis_zone`
 * (posé par le navigateur après autorisation de la géolocalisation) :
 *   "45.67_-0.93" → position arrondie à ~1 km
 *   "all"         → l'utilisateur a choisi « Toute la France » ou refusé la localisation
 * Rien n'est enregistré en base de données.
 */
export const ZONE_COOKIE = "lotoavis_zone";

export type DeviceZone = { lat: number; lng: number } | "all" | null;

export async function getDeviceZone(): Promise<DeviceZone> {
  const raw = (await cookies()).get(ZONE_COOKIE)?.value;
  if (!raw) return null;
  if (raw === "all") return "all";
  const [lat, lng] = raw.split("_").map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100 };
}

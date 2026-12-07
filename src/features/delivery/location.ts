import { GHANA_REGIONS } from "@/config/locale";
import { GHANA_PLACES } from "@/config/ghana-places";
import { deliveryQuote, inGhana, type DeliveryQuote, type GeoPoint } from "@/config/delivery";

/**
 * Where an order goes. One shape for "Deliver to" in the header, checkout and tracking, so a
 * place chosen once flows through the whole journey.
 */
export type DeliveryLocation = {
  /** Neighbourhood, street or landmark the customer picked, e.g. "East Legon". */
  place: string;
  city: string;
  region: string;
  /** House number, street or nearby landmark (checkout). */
  details?: string;
  /** GhanaPost GPS digital address, e.g. GA-183-8164 (optional). */
  digitalAddress?: string;
  lat?: number;
  lon?: number;
};

export const DEFAULT_LOCATION: DeliveryLocation = { place: "Accra", city: "Accra", region: "Greater Accra" };

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();

/** Instant suggestions from the built-in list: prefix matches first, then word and substring matches. */
export function searchLocalPlaces(query: string, limit = 6): DeliveryLocation[] {
  const q = norm(query);
  if (!q) return [];
  const scored = GHANA_PLACES.map((p) => {
    const n = norm(p.place);
    const score = n.startsWith(q) ? 0 : n.split(" ").some((w) => w.startsWith(q)) ? 1 : n.includes(q) || norm(p.city).startsWith(q) ? 2 : 9;
    return { p, score };
  }).filter((x) => x.score < 9);
  scored.sort((a, b) => a.score - b.score || a.p.place.length - b.p.place.length);
  return scored.slice(0, limit).map(({ p }) => ({ place: p.place, city: p.city, region: p.region, lat: p.lat, lon: p.lon }));
}

/** Maps a region name from a map service ("Greater Accra Region") to one of Ghana's 16 regions. */
export function normaliseRegion(raw: string | undefined): string | null {
  if (!raw) return null;
  const r = norm(raw.replace(/\bregion\b/i, ""));
  return GHANA_REGIONS.find((g) => norm(g) === r) ?? null;
}

type PhotonProps = { name?: string; street?: string; housenumber?: string; district?: string; locality?: string; city?: string; county?: string; state?: string; countrycode?: string };

/** Converts a Photon (OpenStreetMap) result into a delivery location; null when outside Ghana. */
export function fromPhoton(p: PhotonProps, coords?: [number, number]): DeliveryLocation | null {
  if (p.countrycode && p.countrycode.toUpperCase() !== "GH") return null;
  const region = normaliseRegion(p.state);
  if (!region) return null;
  const city = p.city ?? p.county ?? p.locality ?? p.district ?? p.name ?? region;
  const street = [p.housenumber, p.street].filter(Boolean).join(" ");
  const place = p.name && p.name !== city ? p.name : p.district ?? p.locality ?? city;
  return {
    place,
    city,
    region,
    details: street || undefined,
    ...(coords ? { lon: coords[0], lat: coords[1] } : {}),
  };
}

export function formatLocation(l: Pick<DeliveryLocation, "place" | "city" | "region">): string {
  return [l.place, l.city !== l.place ? l.city : null, l.region].filter(Boolean).join(", ");
}

export function shortLocation(l: Pick<DeliveryLocation, "place" | "city">): string {
  return l.place === l.city ? l.city : `${l.place}, ${l.city}`;
}

/** GhanaPost GPS: two letters, 3–4 digits, 4 digits (e.g. GA-183-8164). Input is tidied first. */
export function normaliseDigitalAddress(input: string): string | null {
  const s = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const m = /^([A-Z]{2})(\d{3,4})(\d{4})$/.exec(s);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

/** Parse untrusted stored data. */
export function parseLocation(raw: unknown): DeliveryLocation | null {
  if (typeof raw !== "object" || raw === null) return null;
  const o = raw as Record<string, unknown>;
  const str = (k: string, max = 120) => (typeof o[k] === "string" && (o[k] as string).trim() ? (o[k] as string).trim().slice(0, max) : undefined);
  const place = str("place"), city = str("city"), region = str("region");
  if (!place || !city || !region || !(GHANA_REGIONS as readonly string[]).includes(region)) return null;
  const num = (k: string) => (typeof o[k] === "number" && Number.isFinite(o[k]) ? (o[k] as number) : undefined);
  return { place, city, region, details: str("details", 200), digitalAddress: str("digitalAddress", 16), lat: num("lat"), lon: num("lon") };
}

/**
 * Where an order goes, for pricing: the location's own coordinates when known, otherwise the
 * built-in place it names, otherwise the region capital (see deliveryQuote).
 */
export function deliveryPoint(l: DeliveryLocation): Partial<GeoPoint> {
  if (inGhana(l)) return { lat: l.lat, lon: l.lon };
  const key = norm(l.place);
  const hit = GHANA_PLACES.find((p) => norm(p.place) === key && p.region === l.region) ?? GHANA_PLACES.find((p) => norm(p.place) === norm(l.city) && p.region === l.region);
  return hit ? { lat: hit.lat, lon: hit.lon } : {};
}

/** Delivery fee, distance and time for a location. */
export function quoteFor(l: DeliveryLocation): DeliveryQuote {
  return deliveryQuote(deliveryPoint(l), l.region);
}

/**
 * Delivery pricing by distance (like ride-hailing fares): a base fee plus a rate per kilometre
 * from our dispatch point in Osu, Accra, set slightly below what couriers in Ghana charge
 * (December 2026 survey: GHS 15–40 within Accra, GHS 60–120 door to door to other cities).
 *
 * The database charges the same amount: private.espr_delivery_fee (migration
 * 20261207090000_distance_delivery_fee) mirrors these numbers. Change both together.
 */
export const DELIVERY_ORIGIN = { label: "central Accra", lat: 5.556, lon: -0.182 } as const;

export const DELIVERY_RATE = {
  basePesewas: 700,
  /** Per kilometre for the first `cityKm` (riders in and around the city). */
  perKmCityPesewas: 100,
  cityKm: 20,
  /** Per kilometre beyond `cityKm` (inter-city courier). */
  perKmLongPesewas: 12,
  minPesewas: 1000,
  maxPesewas: 12000,
  /** Roads are longer than a straight line: straight-line distance × this factor. */
  roadFactor: 1.3,
} as const;

/** Where we deliver to when we only know the region: its capital. */
export const REGION_CAPITALS: Record<string, { lat: number; lon: number }> = {
  "Greater Accra": { lat: 5.556, lon: -0.2 },
  Ashanti: { lat: 6.6885, lon: -1.6244 },
  Western: { lat: 4.899, lon: -1.76 },
  "Western North": { lat: 6.21, lon: -2.49 },
  Central: { lat: 5.105, lon: -1.247 },
  Eastern: { lat: 6.094, lon: -0.259 },
  Volta: { lat: 6.6, lon: 0.47 },
  Oti: { lat: 8.07, lon: 0.18 },
  Bono: { lat: 7.339, lon: -2.326 },
  "Bono East": { lat: 7.59, lon: -1.94 },
  Ahafo: { lat: 6.803, lon: -2.517 },
  Northern: { lat: 9.403, lon: -0.842 },
  Savannah: { lat: 9.083, lon: -1.817 },
  "North East": { lat: 10.527, lon: -0.369 },
  "Upper East": { lat: 10.786, lon: -0.851 },
  "Upper West": { lat: 10.06, lon: -2.5 },
};

export type GeoPoint = { lat: number; lon: number };

/** True if the point lies inside Ghana's bounding box (used to ignore bad coordinates). */
export function inGhana(p: Partial<GeoPoint>): p is GeoPoint {
  return typeof p.lat === "number" && typeof p.lon === "number" && p.lat >= 4.5 && p.lat <= 11.2 && p.lon >= -3.3 && p.lon <= 1.3;
}

/** Road distance estimate in whole kilometres (rounded up) from the dispatch point. */
export function roadKm(p: GeoPoint): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(p.lat - DELIVERY_ORIGIN.lat);
  const dLon = rad(p.lon - DELIVERY_ORIGIN.lon);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(DELIVERY_ORIGIN.lat)) * Math.cos(rad(p.lat)) * Math.sin(dLon / 2) ** 2;
  const km = 2 * 6371 * Math.asin(Math.sqrt(a));
  return Math.ceil(km * DELIVERY_RATE.roadFactor);
}

/** Delivery fee in pesewas for a road distance, rounded up to a whole cedi. */
export function feeForKm(km: number): number {
  const r = DELIVERY_RATE;
  const raw = r.basePesewas + r.perKmCityPesewas * Math.min(km, r.cityKm) + r.perKmLongPesewas * Math.max(km - r.cityKm, 0);
  const rounded = Math.ceil(raw / 100) * 100;
  return Math.min(Math.max(rounded, r.minPesewas), r.maxPesewas);
}

/** Expected delivery time in working days for a road distance. */
export function daysForKm(km: number): [number, number] {
  if (km <= 40) return [1, 2];
  if (km <= 300) return [2, 3];
  return [3, 5];
}

export type DeliveryQuote = { km: number; feePesewas: number; days: [number, number] };

/** Fee and time for a point; falls back to the region capital when the point is unknown. */
export function deliveryQuote(point: Partial<GeoPoint>, region: string): DeliveryQuote {
  const p = inGhana(point) ? point : REGION_CAPITALS[region] ?? REGION_CAPITALS["Greater Accra"]!;
  const km = roadKm(p);
  return { km, feePesewas: feeForKm(km), days: daysForKm(km) };
}

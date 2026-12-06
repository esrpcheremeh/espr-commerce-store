/**
 * Delivery zones, fees and times (Ghana). Interim values until the owner sets courier rates;
 * changing them here changes checkout, tracking and the delivery information everywhere.
 */
export type DeliveryZone = { id: "accra" | "south" | "north"; label: string; feePesewas: number; days: [number, number] };

export const DELIVERY_ZONES: Record<DeliveryZone["id"], DeliveryZone> = {
  accra: { id: "accra", label: "Greater Accra", feePesewas: 2500, days: [1, 2] },
  south: { id: "south", label: "Southern and middle belt", feePesewas: 4500, days: [2, 3] },
  north: { id: "north", label: "Northern Ghana", feePesewas: 6500, days: [3, 5] },
};

/** Orders at or above this subtotal get free delivery. */
export const FREE_DELIVERY_FROM_PESEWAS = 100000;

const SOUTH = new Set(["Ashanti", "Central", "Eastern", "Western", "Western North", "Volta", "Bono", "Bono East", "Ahafo", "Oti"]);

export function zoneForRegion(region: string): DeliveryZone {
  if (region === "Greater Accra") return DELIVERY_ZONES.accra;
  return SOUTH.has(region) ? DELIVERY_ZONES.south : DELIVERY_ZONES.north;
}

export function deliveryFee(region: string, subtotalPesewas: bigint): bigint {
  return subtotalPesewas >= BigInt(FREE_DELIVERY_FROM_PESEWAS) ? 0n : BigInt(zoneForRegion(region).feePesewas);
}

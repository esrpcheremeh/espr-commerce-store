/**
 * US shipping, warranty and returns terms for the ESPR line (owner, 2026-12-11: "as per what is in
 * market"; plan in docs/catalog/espr/README.md). One source for the policy pages, the product page
 * and, once US checkout opens, the shipping charge. Amounts in cents.
 */
export const US_SHIPPING = {
  /** Small items (audio, accessories, charging): free at or above this subtotal, otherwise the flat rate. */
  freeOverCents: 3500,
  flatRateCents: 599,
  smallItemDays: [3, 5] as const,
  /** TVs ship free: parcel up to this size, curbside freight above it. */
  tvParcelMaxInches: 55,
  tvParcelDays: [3, 7] as const,
  tvFreightDays: [5, 10] as const,
};

export const US_WARRANTY = {
  years: 1,
  /** Report a product that arrives not working within this many hours for a free replacement. */
  deadOnArrivalHours: 48,
};

export const US_RETURNS = {
  days: 30,
  /** Restocking fee on opened TVs that are not defective. */
  tvRestockingPercent: 15,
  /** Report damaged, defective or wrong items within this many days. */
  problemReportDays: 7,
};

/**
 * Shipping charge in cents for an order subtotal. Every ESPR TV costs more than the free-shipping
 * threshold, so any order with a TV ships free.
 */
export function usShippingCents(subtotalCents: number): number {
  return subtotalCents >= US_SHIPPING.freeOverCents ? 0 : US_SHIPPING.flatRateCents;
}

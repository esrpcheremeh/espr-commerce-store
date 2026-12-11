/**
 * US shipping, warranty and returns terms for the ESPR line (owner, 2026-12-11: "as per what is in
 * market"; plan in docs/catalog/espr/README.md). One source for the policy pages, the product page
 * and, once US checkout opens, the shipping charge. Amounts in cents.
 */
export const US_SHIPPING = {
  /** Small items (audio, accessories, charging): free when they total at least this, otherwise the flat rate. TVs never count. */
  freeOverCents: 3500,
  flatRateCents: 599,
  smallItemDays: [3, 5] as const,
  /**
   * TVs are not free (owner 2026-12-11). Shipping is charged per TV, by size and delivery address, and
   * shown at checkout: parcel up to this size, curbside freight above it. Rates are set before US checkout opens.
   */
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
 * Shipping in cents for the small items in an order (audio, accessories, charging), from their
 * subtotal alone: TVs never count towards free shipping and their shipping is charged separately.
 */
export function usSmallItemShippingCents(smallItemsSubtotalCents: number): number {
  if (smallItemsSubtotalCents <= 0) return 0;
  return smallItemsSubtotalCents >= US_SHIPPING.freeOverCents ? 0 : US_SHIPPING.flatRateCents;
}

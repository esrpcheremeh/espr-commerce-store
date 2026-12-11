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
   * TVs are not free (owner 2026-12-11). Shipping is charged per TV by delivery zone (US_TV_SHIPPING_ZONES):
   * parcel up to this size, curbside freight above it.
   */
  tvParcelMaxInches: 55,
  tvParcelDays: [3, 7] as const,
  tvFreightDays: [5, 10] as const,
};

/**
 * TV shipping zones from the East Coast warehouse (owner 2026-12-11: "location based prices ... set
 * price around that zone"). Zones follow ground-carrier distance; prices are per TV, in cents, set at
 * typical US market rates for ground parcel (up to tvParcelMaxInches) and curbside freight (larger TVs).
 * Together the zones cover the 48 contiguous states and D.C. exactly once; TVs do not ship elsewhere.
 */
export const US_TV_SHIPPING_ZONES = [
  {
    id: "east",
    name: "Northeast and Mid-Atlantic",
    states: ["CT", "DC", "DE", "MA", "MD", "ME", "NH", "NJ", "NY", "PA", "RI", "VA", "VT", "WV"],
    parcelCents: 2999,
    freightCents: 7999,
  },
  {
    id: "southeast-midwest",
    name: "Southeast and Great Lakes",
    states: ["AL", "FL", "GA", "IL", "IN", "KY", "MI", "NC", "OH", "SC", "TN", "WI"],
    parcelCents: 3999,
    freightCents: 9999,
  },
  {
    id: "central",
    name: "Central and South",
    states: ["AR", "IA", "KS", "LA", "MN", "MO", "MS", "ND", "NE", "OK", "SD", "TX"],
    parcelCents: 4999,
    freightCents: 11999,
  },
  {
    id: "west",
    name: "Mountain and West Coast",
    states: ["AZ", "CA", "CO", "ID", "MT", "NM", "NV", "OR", "UT", "WA", "WY"],
    parcelCents: 5999,
    freightCents: 14999,
  },
] as const;

export type UsTvShippingZone = (typeof US_TV_SHIPPING_ZONES)[number];

/** The TV shipping zone for a two-letter state code, or null where TVs do not ship (AK, HI, territories). */
export function usTvShippingZone(state: string): UsTvShippingZone | null {
  const code = state.trim().toUpperCase();
  return US_TV_SHIPPING_ZONES.find((z) => (z.states as readonly string[]).includes(code)) ?? null;
}

/** Shipping in cents for one TV of this screen size to this state, or null if TVs do not ship there. */
export function usTvShippingCents(state: string, screenInches: number): number | null {
  const zone = usTvShippingZone(state);
  if (!zone) return null;
  return screenInches <= US_SHIPPING.tvParcelMaxInches ? zone.parcelCents : zone.freightCents;
}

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
 * subtotal alone: TVs never count towards free shipping and are charged per TV (usTvShippingCents).
 */
export function usSmallItemShippingCents(smallItemsSubtotalCents: number): number {
  if (smallItemsSubtotalCents <= 0) return 0;
  return smallItemsSubtotalCents >= US_SHIPPING.freeOverCents ? 0 : US_SHIPPING.flatRateCents;
}

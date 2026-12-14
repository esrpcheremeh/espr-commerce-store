/**
 * US shipping, warranty and returns terms for the ESPR line (owner, 2026-12-11: "as per what is in
 * market"; plan in docs/catalog/espr/README.md). One source for the policy pages, the product page
 * and, once US checkout opens, the shipping charge. Amounts in cents.
 */
export const US_SHIPPING = {
  /** Small items (audio, accessories, charging): free when they total at least this, otherwise the flat rate. TVs never count. */
  freeOverCents: 3500,
  flatRateCents: 599,
  /** Business days to process an order before it ships (counted in the delivery dates shown). */
  processingDays: 1,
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
 * price around that zone"). Zones follow ground-carrier distance; prices are the store's own flat rates
 * per TV, in cents, for ground parcel (up to tvParcelMaxInches) and curbside freight (larger TVs). They
 * are store prices, never presented as carrier quotes.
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

/**
 * California Covered Electronic Waste Recycling Fee per TV (CDTFA, 2026 rates), charged on TVs shipped
 * to California and shown on its own line. The database charges it (private.espr_us_recycling_fee);
 * this copy is for the policy pages.
 */
export const US_CA_EWASTE_FEE = [
  { label: "Screens under 15\"", cents: 400 },
  { label: "15\" to under 35\"", cents: 500 },
  { label: "35\" or larger", cents: 600 },
] as const;

/** Customer service hours (WhatsApp and email replies), US Eastern time. */
export const US_SUPPORT_HOURS = { days: "Monday–Saturday", open: "8:00 AM", close: "5:30 PM", zone: "ET", short: "Mon–Sat, 8:00 AM–5:30 PM ET" } as const;

/** Self-service cancellation: from the order page until the order ships. */
export const US_CANCELLATION = { until: "shipped" as const, text: "Cancel from your order page until it ships." };

export type UsShipmentKind = "small" | "parcel" | "freight";

/** How an order ships, from its largest TV (inches; 0 when it has none). */
export function usShipmentKind(largestTvInches: number): UsShipmentKind {
  if (!largestTvInches) return "small";
  return largestTvInches <= US_SHIPPING.tvParcelMaxInches ? "parcel" : "freight";
}

/** Delivery time in business days for an order (the policy's ranges; the slowest item decides). */
export function usDeliveryDays(largestTvInches: number): readonly [number, number] {
  const kind = usShipmentKind(largestTvInches);
  return kind === "small" ? US_SHIPPING.smallItemDays : kind === "parcel" ? US_SHIPPING.tvParcelDays : US_SHIPPING.tvFreightDays;
}

/** Shipping method name shown at checkout and on the receipt. */
export const US_SHIPMENT_LABEL: Record<UsShipmentKind, string> = {
  small: "Standard shipping",
  parcel: "Standard shipping (TV parcel)",
  freight: "Curbside freight (large TV)",
};

/**
 * Screen size in inches of a TV variant (the "Screen size" attribute, else the variant name), the same
 * rule as the database (private.espr_largest_tv_inches); 0 for anything that is not a TV.
 */
export function tvInches(categorySlug: string | null | undefined, attributes: unknown, variantName: string): number {
  if (categorySlug !== "espr-tvs") return 0;
  const size = attributes && typeof attributes === "object" ? (attributes as Record<string, unknown>)["Screen size"] : undefined;
  const fromAttr = typeof size === "string" ? /(\d+)/.exec(size)?.[1] : undefined;
  const fromName = /(\d+)"/.exec(variantName)?.[1];
  return Number(fromAttr ?? fromName ?? 999);
}

/** The date `days` business days (Monday to Friday) after `from`. */
export function addBusinessDays(from: Date, days: number): Date {
  const d = new Date(from.getTime());
  let left = days;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) left -= 1;
  }
  return d;
}

/** Expected delivery window for an order placed (or paid) at `from`: processing, then the carrier's business days. */
export function usDeliveryWindow(from: Date, largestTvInches: number): [Date, Date] {
  const [a, b] = usDeliveryDays(largestTvInches);
  const p = US_SHIPPING.processingDays;
  return [addBusinessDays(from, p + a), addBusinessDays(from, p + b)];
}

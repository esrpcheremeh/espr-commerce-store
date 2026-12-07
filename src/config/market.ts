/**
 * Market configuration: country, language, currency and the customer-facing promises that depend
 * on where the store sells (delivery area, payment methods). Separate from the brand
 * (src/config/brand.ts) so the store can move between markets without a rebuild.
 *
 * Only Ghana is configured. A United States market needs owner-confirmed shipping, payment and
 * sales-tax decisions first (docs/market-transition.md); nothing here is assumed for it.
 * Detailed Ghana data stays in src/config/{delivery,ghana-places,locale}.ts.
 */
export type MarketId = "gh";

export type Market = {
  id: MarketId;
  country: string;
  /** BCP 47 language tag for <html lang> and the manifest. */
  lang: string;
  currency: "GHS";
  /** Short phrase used in page titles, e.g. "Shop online in Ghana". */
  titleSuffix: string;
  hero: { headline: string; place: string; showFlag: boolean };
  promises: { delivery: string; payments: string; returns: string };
};

export const MARKETS: Record<MarketId, Market> = {
  gh: {
    id: "gh",
    country: "Ghana",
    lang: "en-GH",
    currency: "GHS",
    titleSuffix: "Shop online in Ghana",
    hero: { headline: "Shop Quality Products", place: "Ghana", showFlag: true },
    promises: { delivery: "Across Ghana", payments: "Mobile Money, Card & More", returns: "Hassle-free within 7 days" },
  },
};

export const MARKET: Market = MARKETS.gh;

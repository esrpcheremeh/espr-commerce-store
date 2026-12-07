/**
 * Market configuration: country, language, currency, phone and address rules, and the
 * customer-facing promises that depend on where the store sells. Separate from the brand
 * (src/config/brand.ts) so the store can move between markets without a rebuild.
 *
 * Chosen at build time by NEXT_PUBLIC_MARKET ("gh" by default, "us"). The United States market is
 * prepared in code only: the database accepts Ghana orders only until the owner approves the USD
 * migration, so `databaseReady` is false: checkout does not submit and the WhatsApp sign-up is hidden (docs/market-transition.md).
 * Values marked "owner" are business decisions that must not be assumed; they stay null until
 * the owner confirms them.
 */
export type MarketId = "gh" | "us";
export type PaymentMethodId = "momo" | "card" | "cod";

export type Market = {
  id: MarketId;
  country: string;
  /** ISO 3166-1 alpha-2. */
  countryCode: "GH" | "US";
  /** BCP 47 language tag for <html lang>, the manifest and number/date formatting. */
  lang: string;
  currency: "GHS" | "USD";
  /** Plural name used in staff hints, e.g. "Enter a price in cedis". */
  currencyName: string;
  /** Full name, e.g. "Ghana cedis". */
  currencyLongName: string;
  /** Symbol for staff field labels, e.g. "GH₵". */
  currencySymbol: string;
  /** "code" shows "GHS 12.00" (approved Ghana design); "symbol" shows "$12.00". */
  currencyDisplay: "code" | "symbol";
  /** IANA time zone for order times shown to customers and staff. */
  timeZone: string;
  phone: { prefix: "+233" | "+1"; placeholder: string; example: string };
  /** How the delivery address is collected. */
  address: "gh-place" | "us-postal";
  /** Payment methods offered at checkout, in order. */
  payments: PaymentMethodId[];
  /** Whether the database accepts this market's orders, phone numbers and addresses (checkout, WhatsApp sign-up). */
  databaseReady: boolean;
  /** Short phrase used in page titles, e.g. "Shop online in Ghana". */
  titleSuffix: string;
  hero: { headline: string; place: string; showFlag: boolean };
  /** Trust-strip promises; null hides the line until the owner confirms the policy. */
  promises: { delivery: string | null; payments: string; returns: string | null };
};

export const MARKETS: Record<MarketId, Market> = {
  gh: {
    id: "gh",
    country: "Ghana",
    countryCode: "GH",
    lang: "en-GH",
    currency: "GHS",
    currencyName: "cedis",
    currencyLongName: "Ghana cedis",
    currencySymbol: "GH₵",
    currencyDisplay: "code",
    timeZone: "Africa/Accra",
    phone: { prefix: "+233", placeholder: "024 123 4567", example: "024 123 4567" },
    address: "gh-place",
    payments: ["momo", "card", "cod"],
    databaseReady: true,
    titleSuffix: "Shop online in Ghana",
    hero: { headline: "Shop Quality Products", place: "Ghana", showFlag: true },
    promises: { delivery: "Across Ghana", payments: "Mobile Money, Card & More", returns: "Hassle-free within 7 days" },
  },
  us: {
    id: "us",
    country: "United States",
    countryCode: "US",
    lang: "en-US",
    currency: "USD",
    currencyName: "dollars",
    currencyLongName: "US dollars",
    currencySymbol: "$",
    currencyDisplay: "symbol",
    // Owner: confirm the business's home time zone (state of registration). Eastern until then.
    timeZone: "America/New_York",
    phone: { prefix: "+1", placeholder: "(212) 555-0123", example: "(212) 555-0123" },
    address: "us-postal",
    // Owner: the card provider (and any wallets such as PayPal) needs approval; card only until then.
    payments: ["card"],
    databaseReady: false,
    titleSuffix: "Shop online in the USA",
    hero: { headline: "Shop Quality Products", place: "the USA", showFlag: false },
    // Owner: states served, shipping speed and the returns window are not confirmed yet.
    promises: { delivery: null, payments: "Secure card checkout", returns: null },
  },
};

export const MARKET: Market = MARKETS[process.env.NEXT_PUBLIC_MARKET === "us" ? "us" : "gh"];

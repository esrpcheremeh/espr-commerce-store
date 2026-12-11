/**
 * Market configuration: country, language, currency, phone and address rules, and the
 * customer-facing promises that depend on where the store sells. Separate from the brand
 * (src/config/brand.ts) so the store can move between markets without a rebuild.
 *
 * Chosen at build time by NEXT_PUBLIC_MARKET ("gh" by default, "us"). The United States market is
 * live in test mode: US orders are stored and tracked with simulated payments (no money moves) until
 * Stripe is connected (docs/decisions/0004-stripe-us-card-payments.md).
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
  /** Whether to offer WhatsApp deals and checkout reminders (needs databaseReady). */
  whatsAppSignUp: boolean;
  /** Short phrase used in page titles, e.g. "Shop online in Ghana". */
  titleSuffix: string;
  /**
   * Home banner text. `eyebrow`: small label above the headline (null hides it). The headline reads
   * "<headline> in <placePrefix><place>", with `place` highlighted. `mobileHeadline`: shorter phone headline.
   * `lineup`: short and full category lists under the headline.
   */
  hero: { eyebrow: string | null; headline: string; placePrefix: string; place: string; mobileHeadline: string; showFlag: boolean; lineup: { short: string; full: string } };
  /** Published store details. A null address hides the street address and map; `area` says where the business is based. */
  store: { address: string | null; area: string; location: { lat: number; lon: number } | null; hours: string; policiesUpdated: string };
  /** Trust-strip promises; null hides the line until the owner confirms the policy. */
  promises: { delivery: string | null; payments: string; trust: string; returns: string | null };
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
    whatsAppSignUp: true,
    titleSuffix: "Shop online in Ghana",
    hero: { eyebrow: null, headline: "Shop Quality Products", placePrefix: "", place: "Ghana", mobileHeadline: "Quality General Merchandise", showFlag: true, lineup: { short: "Electronics • Home • Fashion • Beauty", full: "Electronics • Home & Living • Fashion • Beauty • More" } },
    store: {
      address: "Kwame Nkrumah Avenue, Accra Central (CBD), Accra, Ghana",
      area: "Accra Central, Ghana",
      // Map pin for the address (approximate, street level).
      location: { lat: 5.5525, lon: -0.2075 },
      hours: "Monday to Saturday, 8am to 6pm",
      policiesUpdated: "6 December 2026",
    },
    promises: { delivery: "Across Ghana", payments: "Mobile Money, Card & More", trust: "Shop with confidence", returns: "Hassle-free within 7 days" },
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
    // Owner 2026-12-08: based in New York.
    timeZone: "America/New_York",
    phone: { prefix: "+1", placeholder: "(212) 555-0123", example: "(212) 555-0123" },
    address: "us-postal",
    // Owner: the card provider (and any wallets such as PayPal) needs approval; card only until then.
    payments: ["card"],
    // Owner 2026-12-11: orders open in test mode (simulated payments) until the store moves to its own
    // domain and Stripe; supabase/migrations/20261211120000_us_test_mode_checkout.sql.
    databaseReady: true,
    // WhatsApp for US customers is an open owner decision (docs/market-transition.md).
    whatsAppSignUp: false,
    titleSuffix: "Shop online in the USA",
    hero: { eyebrow: "Premium Electronics", headline: "Shop Quality Products", placePrefix: "the ", place: "USA", mobileHeadline: "Premium ESPR Electronics", showFlag: false, lineup: { short: "ESPR TVs • Audio • Charging", full: "ESPR TVs • Audio • TV Accessories • Charging" } },
    store: {
      // Owner 2026-12-08: the business operates remotely (online sales, shipped nationwide). No street
      // address is published: a made-up address would mislead customers. Add a real mailing address here.
      address: null,
      area: "New York, United States",
      location: null,
      hours: "Monday to Saturday, 8:00am to 5:30pm Eastern time",
      policiesUpdated: "December 11, 2026",
    },
    // Owner 2026-12-08: ships to all states. Returns: 30 days, the US norm (owner may change).
    // ESPR line (2026-12-11): shipping, warranty and returns terms in src/config/us-policies.ts.
    promises: { delivery: "Across the USA", payments: "Safe and reliable checkout", trust: "Quality products you can trust", returns: "Hassle-free within 30 days" },
  },
};

export const MARKET: Market = MARKETS[process.env.NEXT_PUBLIC_MARKET === "us" ? "us" : "gh"];

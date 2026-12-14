import { ESPR_COLORS, HUGCHOICE_COLORS } from "./design-tokens";

/**
 * Brand identity: name, logo, icons and colour theme. Independent of the market (country,
 * currency, delivery, payments: src/config/market.ts) and of the commerce engine.
 *
 * The active brand is chosen at build time with NEXT_PUBLIC_BRAND ("espr" by default), so a new
 * identity can be previewed on a branch without touching production. Colours live in
 * src/styles/globals.css (Hug Choice in @theme, ESPR under [data-brand="espr"]), mirrored in
 * ./design-tokens.ts; logo files under public/brand/.
 */
export type BrandId = "espr" | "hugchoice";

export type Brand = {
  id: BrandId;
  /** Customer-facing store name. */
  name: string;
  /** Short name for tabs, app icons and "New to …?" prompts. */
  shortName: string;
  /** Registered company name (policies, footer). */
  legalName: string;
  tagline: string | null;
  /** Name in the footer copyright line. */
  copyrightHolder: string;
  logo: { src: string; white: string; width: number; height: number };
  icons: { favicon: string; faviconType: string; apple: string; pwa192: string; pwa512: string; maskable512: string };
  /** Browser UI colour (matches --color-navy for the brand). */
  themeColor: string;
};

export const BRANDS: Record<BrandId, Brand> = {
  espr: {
    id: "espr",
    name: "ESPR Commerce Store",
    shortName: "ESPR",
    legalName: "ESPR COMMERCE STORE",
    tagline: "SHOP • ORDER • RECEIVE",
    copyrightHolder: "ESPR Commerce Store",
    logo: { src: "/brand/espr-logo.svg", white: "/brand/espr-logo-white.svg", width: 208, height: 66 },
    icons: {
      favicon: "/brand/espr-favicon.svg", faviconType: "image/svg+xml", apple: "/brand/espr-apple-icon.png",
      pwa192: "/brand/icon-192.png", pwa512: "/brand/icon-512.png", maskable512: "/brand/icon-maskable-512.png",
    },
    themeColor: ESPR_COLORS.navy,
  },
  hugchoice: {
    id: "hugchoice",
    name: "Hug Choice",
    shortName: "Hug Choice",
    // Registered name per the owner (2026-12-07). The supplied logo artwork reads "Hugchoice llc".
    legalName: "Hug Choice LLC",
    tagline: null,
    copyrightHolder: "Hug Choice LLC",
    logo: { src: "/brand/hugchoice/hugchoice-logo.svg", white: "/brand/hugchoice/hugchoice-logo-white.svg", width: 754, height: 419 },
    icons: {
      favicon: "/brand/hugchoice/hugchoice-favicon.ico", faviconType: "image/x-icon", apple: "/brand/hugchoice/hugchoice-apple-icon.png",
      pwa192: "/brand/hugchoice/hugchoice-icon-192.png", pwa512: "/brand/hugchoice/hugchoice-icon-512.png", maskable512: "/brand/hugchoice/hugchoice-icon-maskable-512.png",
    },
    themeColor: HUGCHOICE_COLORS.navy,
  },
};

export const BRAND: Brand = BRANDS[process.env.NEXT_PUBLIC_BRAND === "hugchoice" ? "hugchoice" : "espr"];

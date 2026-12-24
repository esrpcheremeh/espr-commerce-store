import { BRAND_COLORS } from "./design-tokens";

/**
 * Brand identity: name, logo, icons and colour theme. Independent of the market (country,
 * currency, delivery, payments: src/config/market.ts) and of the commerce engine.
 *
 * The active brand is chosen at build time with NEXT_PUBLIC_BRAND ("espr" by default), so a new
 * identity can be previewed on a branch without touching production. Colours live in
 * src/styles/globals.css, mirrored in ./design-tokens.ts.
 *
 * Official logo (owner 2026-12-20, updated 2026-12-24 with the slogan "Choose Smart. Live better."):
 * the ESPR logo is used on every surface for every brand; only the names below differ. Vector paths
 * traced from docs/design/espr/espr-logo-original.jpg, transparent background. The white version is
 * the same paths in white, for navy surfaces such as the footer. This is the single place logo files
 * are named: pages use <BrandLogo> (src/components/layout/brand-logo.tsx), emails EMAIL_LOGO_URL.
 * The favicon and app icons are separate and unchanged.
 */
const ESPR_LOGO = { src: "/brand/espr/espr-logo.svg", white: "/brand/espr/espr-logo-white.svg", email: "/brand/espr/espr-logo-email.png", width: 934, height: 443 } as const;
const ESPR_ICONS = {
  favicon: "/brand/espr/espr-favicon.svg", faviconType: "image/svg+xml", apple: "/brand/espr/espr-apple-icon.png",
  pwa192: "/brand/espr/espr-icon-192.png", pwa512: "/brand/espr/espr-icon-512.png", maskable512: "/brand/espr/espr-icon-maskable-512.png",
} as const;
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
  /** Logo files: SVG for pages, PNG for emails (email apps do not show SVG). */
  logo: { src: string; white: string; email: string; width: number; height: number };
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
    logo: ESPR_LOGO,
    icons: ESPR_ICONS,
    themeColor: BRAND_COLORS.navy,
  },
  hugchoice: {
    id: "hugchoice",
    name: "Hug Choice",
    shortName: "Hug Choice",
    // Registered name per the owner (2026-12-07).
    legalName: "Hug Choice LLC",
    tagline: null,
    copyrightHolder: "Hug Choice LLC",
    logo: ESPR_LOGO,
    icons: ESPR_ICONS,
    themeColor: BRAND_COLORS.navy,
  },
};

export const BRAND: Brand = BRANDS[process.env.NEXT_PUBLIC_BRAND === "hugchoice" ? "hugchoice" : "espr"];

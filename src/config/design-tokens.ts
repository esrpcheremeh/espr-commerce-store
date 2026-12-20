/**
 * Colour tokens for places CSS variables cannot reach: HTML emails, Stripe's payment form, the
 * browser theme colour and the last-resort error page. Mirrors src/styles/globals.css exactly
 * (design-tokens.test.ts fails if they differ). The official ESPR logo is the source of truth
 * (HUG_CHOICE_DESIGN_CONSTITUTION.md, section 2 and Annex E); components use the CSS utilities.
 */
export const BRAND_COLORS = {
  brandNavy: "#012a74",
  brandBlue: "#0355de",
  brandRed: "#fc0303",
  brandPurple: "#4e0675",
  navy: "#012a74",
  navy700: "#023999",
  navy50: "#ebf1fc",
  royal: "#0355de",
  accent: "#d90202",
  accent600: "#b80202",
  accent700: "#a50202",
  accent50: "#ffebeb",
  complementary: "#0355de",
  complementary700: "#0144b6",
  surface: "#ffffff",
  canvas: "#f6f8fa",
  ink: "#172536",
  muted: "#526274",
  line: "#dce3ea",
  lineStrong: "#7b8794",
  success: "#167447",
  danger: "#b42318",
  warning: "#8a5300",
} as const;

export type ColorTokens = { [K in keyof typeof BRAND_COLORS]: string };

/** The colour set for a brand id (BRAND.id from src/config/brand.ts): one logo, one palette. */
export function colorsFor(brandId: "espr" | "hugchoice"): ColorTokens {
  return { espr: BRAND_COLORS, hugchoice: BRAND_COLORS }[brandId];
}

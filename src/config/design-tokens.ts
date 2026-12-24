/**
 * Colour tokens for places CSS variables cannot reach: HTML emails, Stripe's payment form, the
 * browser theme colour and the last-resort error page. Mirrors src/styles/globals.css exactly
 * (design-tokens.test.ts fails if they differ). The official ESPR logo is the source of truth
 * (HUG_CHOICE_DESIGN_CONSTITUTION.md, section 2 and Annex E); components use the CSS utilities.
 */
export const BRAND_COLORS = {
  brandNavy: "#002785",
  brandBlue: "#0355de",
  brandRed: "#fc0100",
  brandPurple: "#4e0675",
  navy: "#002785",
  navy700: "#0137a4",
  navy50: "#ebf1fc",
  royal: "#0355de",
  accent: "#d80100",
  accent600: "#b70100",
  accent700: "#a40100",
  accent50: "#ffebeb",
  complementary: "#0355de",
  complementary700: "#0144b6",
  surface: "#ffffff",
  canvas: "#f6f8fa",
  canvasAdmin: "#eef2f8",
  lineSoft: "#e3e9f2",
  chart1: "#0355de",
  chart2: "#d80100",
  chart3: "#7c3aed",
  chart4: "#0e9f8e",
  chartOther: "#94a3b8",
  artBox: "#d9a86c",
  artBoxTop: "#e8c18f",
  artBoxSide: "#bf8c52",
  artTape: "#d4a46b",
  artShelf: "#d6e0f0",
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

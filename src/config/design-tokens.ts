/**
 * Colour tokens for places CSS variables cannot reach: HTML emails, Stripe's payment form, the
 * browser theme colour and the last-resort error page. Mirrors src/styles/globals.css exactly
 * (design-tokens.test.ts fails if they differ). The Hug Choice LLC logo is the source of truth
 * (HUG_CHOICE_DESIGN_CONSTITUTION.md, section 2); components use the CSS utilities instead.
 */
export const HUGCHOICE_COLORS = {
  brandNavy: "#011456",
  brandBlue: "#013eaf",
  brandRed: "#f01614",
  brandSky: "#0c7bee",
  navy: "#011456",
  navy700: "#012375",
  navy50: "#ebf0f9",
  royal: "#013eaf",
  accent: "#d81412",
  accent600: "#b9110f",
  accent700: "#a80f0e",
  accent50: "#feecec",
  complementary: "#0c7bee",
  complementary700: "#0a62be",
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

/** Archived ESPR (Ghana) values that differ ([data-brand="espr"] in globals.css). */
export const ESPR_COLORS = {
  ...HUGCHOICE_COLORS,
  navy: "#082d55",
  navy700: "#0d3d70",
  navy50: "#e8eef5",
  royal: "#0b3a6b",
  accent: "#ff7900",
  accent600: "#e56b00",
  accent700: "#c25700",
  accent50: "#fff3e8",
} as const;

export type ColorTokens = { [K in keyof typeof HUGCHOICE_COLORS]: string };

/** The colour set for a brand id (BRAND.id from src/config/brand.ts). */
export function colorsFor(brandId: "espr" | "hugchoice"): ColorTokens {
  return brandId === "espr" ? ESPR_COLORS : HUGCHOICE_COLORS;
}

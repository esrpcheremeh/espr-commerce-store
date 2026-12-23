import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BRAND_COLORS, colorsFor } from "./design-tokens";
import { BRANDS } from "./brand";

const css = readFileSync(join(__dirname, "../styles/globals.css"), "utf8");
const block = (start: string) => css.slice(css.indexOf(start), css.indexOf("}", css.indexOf(start)));
const vars = (text: string) => Object.fromEntries([...text.matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
const cssName = (k: string) => k.replace(/([A-Z])/g, "-$1").replace(/(\d+)/, "-$1").toLowerCase().replace(/--/g, "-");

function luminance(hex: string) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}
const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

describe("design tokens", () => {
  it("TypeScript mirror matches globals.css", () => {
    const theme = vars(block("@theme {"));
    for (const [k, v] of Object.entries(BRAND_COLORS)) expect([k, theme[cssName(k)]]).toEqual([k, v]);
  });

  it("one logo, one palette: no brand overrides", () => {
    expect(css).not.toContain("[data-brand=");
    expect(colorsFor("espr")).toBe(colorsFor("hugchoice"));
  });

  it("role colours come from the ESPR logo", () => {
    expect(BRAND_COLORS.navy).toBe(BRAND_COLORS.brandNavy);
    expect(BRAND_COLORS.royal).toBe(BRAND_COLORS.brandBlue);
    expect(BRAND_COLORS.complementary).toBe(BRAND_COLORS.brandBlue);
    for (const b of Object.values(BRANDS)) expect(b.themeColor).toBe(BRAND_COLORS.navy);
  });

  it("text and controls meet WCAG 2.2 AA", () => {
    const t = BRAND_COLORS;
    expect(contrast(t.navy, t.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.royal, t.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#ffffff", t.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#ffffff", t.accent600)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.accent700, t.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.complementary700, t.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.muted, t.canvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.muted, t.canvasAdmin)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.navy, t.canvasAdmin)).toBeGreaterThanOrEqual(7);
    expect(contrast(t.lineStrong, t.surface)).toBeGreaterThanOrEqual(3);
    expect(contrast(t.navy, t.navy50)).toBeGreaterThanOrEqual(4.5);
  });
});

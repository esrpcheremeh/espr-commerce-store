import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ESPR_COLORS, HUGCHOICE_COLORS } from "./design-tokens";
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
  it("TypeScript mirror matches globals.css (Hug Choice is the default @theme)", () => {
    const theme = vars(block("@theme {"));
    for (const [k, v] of Object.entries(HUGCHOICE_COLORS)) expect([k, theme[cssName(k)]]).toEqual([k, v]);
  });

  it("archived ESPR overrides match globals.css", () => {
    const espr = vars(block('[data-brand="espr"]'));
    for (const [k, v] of Object.entries(espr)) expect([k, v]).toEqual([k, (ESPR_COLORS as Record<string, string>)[k.replace(/-(\w)/g, (_, c: string) => c)]]);
  });

  it("role colours come from the logo", () => {
    expect(HUGCHOICE_COLORS.navy).toBe(HUGCHOICE_COLORS.brandNavy);
    expect(HUGCHOICE_COLORS.royal).toBe(HUGCHOICE_COLORS.brandBlue);
    expect(HUGCHOICE_COLORS.complementary).toBe(HUGCHOICE_COLORS.brandSky);
    expect(BRANDS.hugchoice.themeColor).toBe(HUGCHOICE_COLORS.navy);
  });

  it("text and controls meet WCAG 2.2 AA", () => {
    const t = HUGCHOICE_COLORS;
    expect(contrast(t.navy, t.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.royal, t.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#ffffff", t.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#ffffff", t.accent600)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.accent700, t.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.complementary700, t.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.muted, t.canvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.lineStrong, t.surface)).toBeGreaterThanOrEqual(3);
    expect(contrast(t.navy, t.navy50)).toBeGreaterThanOrEqual(4.5);
  });
});

import { MARKET } from "@/config/market";

/**
 * Shipping size in the market's units: pounds and inches in the United States, kilograms and
 * centimetres elsewhere. Stored as whole grams and millimetres; the editor shows decimals.
 */
export const UNITS = MARKET.id === "us"
  ? { weight: "lb", length: "in", gramsPer: 453.59237, mmPer: 25.4 }
  : { weight: "kg", length: "cm", gramsPer: 1000, mmPer: 10 };

const DECIMAL = /^\d{1,5}(\.\d{1,3})?$/;

/** "2.5" → 1134 (grams in the US). Blank → null. Invalid → undefined. */
export function toGrams(v: string): number | null | undefined {
  const t = v.trim();
  if (!t) return null;
  if (!DECIMAL.test(t)) return undefined;
  const g = Math.round(Number(t) * UNITS.gramsPer);
  return g > 0 && g <= 150000 ? g : undefined;
}

export function toMillimetres(v: string): number | null | undefined {
  const t = v.trim();
  if (!t) return null;
  if (!DECIMAL.test(t)) return undefined;
  const mm = Math.round(Number(t) * UNITS.mmPer);
  return mm > 0 && mm <= 3000 ? mm : undefined;
}

const trim = (n: number, places: number) => String(Number(n.toFixed(places)));
export const fromGrams = (g: number | null) => (g === null ? "" : trim(g / UNITS.gramsPer, 2));
export const fromMillimetres = (mm: number | null) => (mm === null ? "" : trim(mm / UNITS.mmPer, 1));

/** "2.5 lb" / "12 × 8 × 4 in" for the product page. */
export function weightLabel(g: number | null | undefined): string | null {
  return g ? `${fromGrams(g)} ${UNITS.weight}` : null;
}
export function packageLabel(l?: number | null, w?: number | null, h?: number | null): string | null {
  return l && w && h ? `${fromMillimetres(l)} × ${fromMillimetres(w)} × ${fromMillimetres(h)} ${UNITS.length}` : null;
}

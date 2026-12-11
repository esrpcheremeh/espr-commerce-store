/**
 * Discount pricing (DESIGN_SYSTEM.md "Prices and discounts"). The one place that decides whether a
 * price is discounted, so cards, product pages, cart and checkout always agree.
 *
 * A discount is genuine only when the database holds a verified original (compare-at) price above
 * the selling price and the saving is at least 1%. Percentages round down, so a badge never
 * overstates the saving. Nothing here invents a price: with no genuine discount the caller shows
 * the regular price alone.
 */
export type Discount = {
  /** The verified original price (minor units, as stored). */
  comparePesewas: string;
  /** Original minus selling price, per unit. */
  savingsPesewas: bigint;
  /** Whole percent off, rounded down; always 1 or more. */
  percent: number;
};

export function discountOf(pricePesewas: string, compareAtPesewas: string | null | undefined): Discount | null {
  if (compareAtPesewas === null || compareAtPesewas === undefined) return null;
  const price = BigInt(pricePesewas);
  const compare = BigInt(compareAtPesewas);
  if (compare <= price || compare <= 0n) return null;
  const savings = compare - price;
  const percent = Number((savings * 100n) / compare);
  return percent >= 1 ? { comparePesewas: compareAtPesewas, savingsPesewas: savings, percent } : null;
}

/** Total saved across lines, from each line's verified original price. */
export function totalSavings(lines: { pricePesewas: string; compareAtPesewas?: string | null; quantity: number }[]): bigint {
  return lines.reduce((sum, l) => sum + (discountOf(l.pricePesewas, l.compareAtPesewas)?.savingsPesewas ?? 0n) * BigInt(l.quantity), 0n);
}

import { describe, expect, it } from "vitest";
import { cardPrice, isDeal, type CatalogProduct } from "./types";

const product = (variants: [string, string | null][]): CatalogProduct => ({
  id: "p", slug: "p", name: "P", description: null, brand: null, categoryName: "C", categorySlug: "c", imageUrl: null,
  variants: variants.map(([price, compare], i) => ({ id: `v${i}`, name: `V${i}`, sku: `S${i}`, pricePesewas: price, compareAtPesewas: compare, inStock: true, attributes: {} })),
});

describe("cardPrice", () => {
  it("shows a discount only when the compare-at price is higher", () => {
    expect(cardPrice(product([["45000", "50000"]]))).toEqual({ pricePesewas: "45000", comparePesewas: "50000", discountPercent: 10 });
    expect(cardPrice(product([["45000", "45000"]])).discountPercent).toBeNull();
    expect(cardPrice(product([["45000", "40000"]])).comparePesewas).toBeNull();
  });
  it("uses the cheapest variant and rounds the percentage down", () => {
    expect(cardPrice(product([["179900", null], ["165000", "179900"]]))).toMatchObject({ pricePesewas: "165000", discountPercent: 8 });
  });
  it("isDeal needs a real reduction on some variant", () => {
    expect(isDeal(product([["100", null]]))).toBe(false);
    expect(isDeal(product([["100", null], ["90", "120"]]))).toBe(true);
  });
});

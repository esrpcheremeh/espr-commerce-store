import { describe, expect, it } from "vitest";
import { discountOf, totalSavings } from "./pricing";

describe("discountOf", () => {
  it("needs a verified original price above the selling price", () => {
    expect(discountOf("8000", null)).toBeNull();
    expect(discountOf("8000", undefined)).toBeNull();
    expect(discountOf("8000", "8000")).toBeNull();
    expect(discountOf("8000", "7000")).toBeNull();
  });
  it("calculates the saving and rounds the percentage down", () => {
    expect(discountOf("7999", "9999")).toEqual({ comparePesewas: "9999", savingsPesewas: 2000n, percent: 20 });
    expect(discountOf("165000", "179900")?.percent).toBe(8);
  });
  it("treats a saving under 1% as no discount", () => {
    expect(discountOf("99950", "100000")).toBeNull();
  });
});

describe("totalSavings", () => {
  it("adds each line's saving times its quantity, ignoring lines without a discount", () => {
    expect(totalSavings([
      { pricePesewas: "8000", compareAtPesewas: "10000", quantity: 2 },
      { pricePesewas: "5000", compareAtPesewas: null, quantity: 3 },
      { pricePesewas: "5000", quantity: 1 },
    ])).toBe(4000n);
  });
});

import { describe, expect, it } from "vitest";
import type { CatalogProduct } from "./types";
import { editDistance, highlightRanges, indexProduct, normaliseText, scoreSearch, stem } from "./search";

function product(name: string, categoryName: string, description = ""): CatalogProduct {
  return { id: name, slug: name, name, description, brand: "ESPR", categoryName, categorySlug: null, imageUrl: null, variants: [{ id: "v", name: "Default", sku: "ESPR-US-1", pricePesewas: "100", compareAtPesewas: null, inStock: true, attributes: {} }] };
}

const bank = indexProduct(product("ESPR 10,000 mAh Portable Power Bank", "ESPR Charging", "Slim battery pack with USB-C"));
const charger = indexProduct(product("ESPR 65W USB-C GaN Fast Charger", "ESPR Charging"));
const cable = indexProduct(product("ESPR Braided USB-C to USB-C Cable (2-Pack)", "ESPR Charging"));
const tv = indexProduct(product("ESPR 4K UHD Smart TV", "ESPR TVs"));
const earbuds = indexProduct(product("ESPR True Wireless Earbuds with ANC", "ESPR Audio"));
const soundbar = indexProduct(product("ESPR Compact 2.0 Soundbar", "ESPR Audio"));

describe("product search", () => {
  it("normalises, stems and measures typos", () => {
    expect(normaliseText("Café  USB‑C!")).toBe("cafe usb c");
    expect(stem("cables")).toBe("cable");
    expect(stem("batteries")).toBe("battery");
    expect(stem("tvs")).toBe("tv");
    expect(editDistance("chager", "charger", 1)).toBe(1);
  });

  it("matches a single letter by word start only", () => {
    expect(scoreSearch(charger, "c")).toBeGreaterThan(0);
    expect(scoreSearch(cable, "c")).toBeGreaterThan(0);
    expect(scoreSearch(tv, "c")).toBe(0);
    expect(scoreSearch(tv, "e")).toBe(0); // the brand word alone does not count
    expect(scoreSearch(bank, "c")).toBeGreaterThan(0); // category "Charging"
  });

  it("matches partial words, plurals, typos and synonyms", () => {
    expect(scoreSearch(charger, "char")).toBeGreaterThan(0);
    expect(scoreSearch(cable, "cables")).toBeGreaterThan(0);
    expect(scoreSearch(charger, "chager")).toBeGreaterThan(0);
    expect(scoreSearch(bank, "powerbank")).toBeGreaterThan(0);
    expect(scoreSearch(tv, "television")).toBeGreaterThan(0);
    expect(scoreSearch(earbuds, "earphones")).toBeGreaterThan(0);
    expect(scoreSearch(soundbar, "sound bar")).toBeGreaterThan(0);
    expect(scoreSearch(cable, "usb c cord")).toBeGreaterThan(0);
  });

  it("requires every word and ranks name matches above descriptions", () => {
    expect(scoreSearch(tv, "smart zebra")).toBe(0);
    expect(scoreSearch(bank, "power bank")).toBeGreaterThan(scoreSearch(charger, "usb"));
    expect(scoreSearch(bank, "portable")).toBeGreaterThan(scoreSearch(bank, "slim"));
  });

  it("finds highlight ranges for suggestions", () => {
    expect(highlightRanges("ESPR Fast Charger", "char")).toEqual([[10, 14]]);
    expect(highlightRanges("ESPR Fast Charger", "")).toEqual([]);
  });
});

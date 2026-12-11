import { describe, expect, it } from "vitest";
import { hasFilters, listingQuery } from "./listing-params";

describe("listingQuery", () => {
  it("reads every filter from the URL", () => {
    expect(listingQuery({ q: "tv", category: "tvs", sort: "rating", stock: "in", deals: "1", brand: "ESPR,Acme", min: "50", max: "200", rating: "4", page: "2" })).toEqual({
      q: "tv", category: "tvs", sort: "rating", inStockOnly: true, dealsOnly: true, brands: ["ESPR", "Acme"], minPrice: 5000n, maxPrice: 20099n, minRating: 4, page: 2,
    });
  });
  it("ignores malformed values and swaps a reversed price range", () => {
    const q = listingQuery({ sort: "cheapest", min: "-5", max: "abc", rating: "9", page: "x" });
    expect(q).toMatchObject({ sort: undefined, minPrice: undefined, maxPrice: undefined, minRating: undefined, page: 1, brands: undefined });
    expect(listingQuery({ min: "300", max: "100" })).toMatchObject({ minPrice: 10000n, maxPrice: 30099n });
  });
  it("a category page keeps its own category", () => {
    expect(listingQuery({ category: "other" }, "tvs").category).toBe("tvs");
  });
  it("knows when filters are active", () => {
    expect(hasFilters({ q: "tv", sort: "name", view: "list" })).toBe(false);
    expect(hasFilters({ rating: "3" })).toBe(true);
  });
});

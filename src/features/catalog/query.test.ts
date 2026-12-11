import { describe, expect, it } from "vitest";
import { FIXTURE_PRODUCTS } from "./fixtures";
import { applyProductQuery, groupCatalogRows, isFullFrame, normaliseQuery, productFacets, safeImageUrl, scoreProduct } from "./query";
import type { CatalogProduct } from "./types";

describe("catalog query", () => {
  it("normalises and bounds search input", () => {
    expect(normaliseQuery("  rice   cooker ")).toBe("rice cooker");
    expect(normaliseQuery("x".repeat(200))).toHaveLength(80);
  });

  it("ranks name prefix matches first and requires every term", () => {
    const lotion = FIXTURE_PRODUCTS.find((p) => p.slug === "moisturising-body-cream-250ml")!;
    expect(scoreProduct(lotion, "moisturising")).toBeGreaterThan(scoreProduct(lotion, "cream"));
    expect(scoreProduct(lotion, "cream zebra")).toBe(0);
    const page = applyProductQuery(FIXTURE_PRODUCTS, { q: "coffee" }, "preview-fixture");
    expect(page.items[0]?.slug).toBe("ground-coffee-250g");
  });

  it("filters by category and stock, and sorts by exact price", () => {
    const page = applyProductQuery(FIXTURE_PRODUCTS, { category: "home-living", inStockOnly: true, sort: "price-asc" }, "preview-fixture");
    expect(page.items.every((p) => p.categorySlug === "home-living")).toBe(true);
    expect(page.items.map((p) => p.slug)).not.toContain("cotton-bedsheet-set-double");
    expect(page.items[0]?.slug).toBe("bedside-table-lamp");
  });

  it("paginates and clamps the page number", () => {
    const page = applyProductQuery(FIXTURE_PRODUCTS, { pageSize: 5, page: 99 }, "preview-fixture");
    expect(page.page).toBe(page.pageCount);
    expect(page.total).toBe(FIXTURE_PRODUCTS.length);
  });

  it("groups variant rows into products", () => {
    const base = { name: "Pan", slug: "pan", description: null, brand: null, category_name: "Home", attributes: { size: 28 }, compare_at_price_pesewas: null, primary_image: null };
    const products = groupCatalogRows(
      [
        { ...base, product_id: "p1", variant_id: "v1", variant_name: "S", sku: "A", price_pesewas: "100", in_stock: true },
        { ...base, product_id: "p1", variant_id: "v2", variant_name: "L", sku: "B", price_pesewas: 200, in_stock: false },
      ],
      new Map([["Home", "home"]]),
    );
    expect(products).toHaveLength(1);
    expect(products[0]?.variants.map((v) => v.pricePesewas)).toEqual(["100", "200"]);
    expect(products[0]?.variants[0]?.attributes).toEqual({ size: "28" });
    expect(products[0]?.categorySlug).toBe("home");
  });

  it("renders only https image URLs", () => {
    expect(safeImageUrl("products/a.jpg")).toBeNull();
    expect(safeImageUrl("/preview/products/rice.jpg")).toBe("/preview/products/rice.jpg");
    expect(safeImageUrl("/preview/products/../x.jpg")).toBeNull();
    expect(safeImageUrl("javascript:alert(1)")).toBeNull();
    expect(safeImageUrl("https://example.com/a.jpg")).toBe("https://example.com/a.jpg");
    expect(safeImageUrl("/products/illustrations/espr-4k-uhd-smart-tv.webp")).toBe("/products/illustrations/espr-4k-uhd-smart-tv.webp");
    expect(safeImageUrl("/products/illustrations/../x.webp")).toBeNull();
    expect(safeImageUrl("/products/illustrations/x.jpg")).toBeNull();
    expect(isFullFrame("https://images.unsplash.com/photo-1-a?w=1200&h=900&fit=crop&q=80")).toBe(true);
    expect(isFullFrame("https://images.unsplash.com/photo-1-a?w=1200")).toBe(false);
    expect(isFullFrame("/products/illustrations/a.webp")).toBe(true);
  });
});

describe("listing filters and facets", () => {
  const make = (slug: string, cat: string, brand: string, price: number, opts: { compare?: number; rating?: number; inStock?: boolean } = {}): CatalogProduct => ({
    id: slug, slug, name: slug, description: null, brand, categoryName: cat, categorySlug: cat, imageUrl: null,
    rating: opts.rating ? { average: opts.rating, count: 3 } : undefined,
    variants: [{ id: `${slug}-v`, name: "V", sku: slug, pricePesewas: String(price), compareAtPesewas: opts.compare ? String(opts.compare) : null, inStock: opts.inStock ?? true, attributes: {} }],
  });
  const items = [
    make("a", "tvs", "ESPR", 50000, { compare: 60000, rating: 4.5 }),
    make("b", "tvs", "Acme", 30000, { rating: 3.2 }),
    make("c", "audio", "ESPR", 9900, { inStock: false }),
    make("d", "audio", "Acme", 4900, { compare: 9900 }),
  ];
  const names = new Map([["tvs", "TVs"], ["audio", "Audio"]]);

  it("filters by brand, price range and rating", () => {
    expect(applyProductQuery(items, { brands: ["Acme"] }, "live").items.map((p) => p.slug)).toEqual(["b", "d"]);
    expect(applyProductQuery(items, { minPrice: 9000n, maxPrice: 30099n }, "live").items.map((p) => p.slug)).toEqual(["b", "c"]);
    expect(applyProductQuery(items, { minRating: 4 }, "live").items.map((p) => p.slug)).toEqual(["a"]);
  });

  it("sorts by rating (unrated last) and by biggest genuine discount", () => {
    expect(applyProductQuery(items, { sort: "rating" }, "live").items.map((p) => p.slug)).toEqual(["a", "b", "c", "d"]);
    expect(applyProductQuery(items, { sort: "discount" }, "live").items.map((p) => p.slug).slice(0, 2)).toEqual(["d", "a"]);
  });

  it("counts each option against the other active filters", () => {
    const f = productFacets(items, { category: "tvs", brands: ["ESPR"] }, names);
    // Category counts ignore the category filter but keep the brand filter.
    expect(f.categories).toEqual([{ value: "audio", label: "Audio", count: 1 }, { value: "tvs", label: "TVs", count: 1 }]);
    // Brand counts ignore the brand filter but keep the category filter.
    expect(f.brands).toEqual([{ value: "Acme", label: "Acme", count: 1 }, { value: "ESPR", label: "ESPR", count: 1 }]);
    expect(f.price).toEqual({ min: 50000n, max: 50000n });
    expect(f.ratings.find((r) => r.stars === 4)?.count).toBe(1);
    expect(f.anyRated).toBe(true);
    expect(f.deals).toBe(1);
    expect(f.inStock).toBe(1);
  });
});

import { describe, expect, it } from "vitest";
import { FIXTURE_PRODUCTS } from "./fixtures";
import { applyProductQuery, groupCatalogRows, isFullFrame, normaliseQuery, safeImageUrl, scoreProduct } from "./query";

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

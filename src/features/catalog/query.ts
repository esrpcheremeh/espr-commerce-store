import type { CatalogProduct, ProductPage, ProductQuery, DataSource } from "./types";
import { isDeal, isInStock, lowestPrice } from "./types";
import { indexProduct, scoreSearch } from "./search";
import { discountOf } from "./pricing";

export const DEFAULT_PAGE_SIZE = 12;
export const MAX_QUERY_LENGTH = 80;

/** Normalise free-text search input (trim, collapse spaces, bound length). */
export function normaliseQuery(q: string | undefined | null): string {
  return (q ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_QUERY_LENGTH);
}

/** Relevance score (see `search.ts`): typo-, plural- and synonym-tolerant; every word must match. 0 = no match. */
export function scoreProduct(product: CatalogProduct, q: string): number {
  return scoreSearch(indexProduct(product), q);
}

type Scored = { p: CatalogProduct; s: number };
type FilterKey = "category" | "stock" | "deals" | "brand" | "price" | "rating";

/** Whether a product passes every filter except `skip` (facet counts ignore their own filter). */
function passes(p: CatalogProduct, query: ProductQuery, skip?: FilterKey): boolean {
  if (skip !== "category" && query.category && p.categorySlug !== query.category) return false;
  if (skip !== "stock" && query.inStockOnly && !isInStock(p)) return false;
  if (skip !== "deals" && query.dealsOnly && !isDeal(p)) return false;
  if (skip !== "brand" && query.brands?.length && !query.brands.includes(p.brand ?? "")) return false;
  if (skip !== "price") {
    const from = BigInt(lowestPrice(p));
    if (query.minPrice !== undefined && from < query.minPrice) return false;
    if (query.maxPrice !== undefined && from > query.maxPrice) return false;
  }
  if (skip !== "rating" && query.minRating && (p.rating?.average ?? 0) < query.minRating) return false;
  return true;
}

function searched(products: CatalogProduct[], q: string): Scored[] {
  return products.map((p) => ({ p, s: scoreProduct(p, q) })).filter(({ s }) => s > 0);
}

/** Biggest genuine discount among a product's variants (whole percent), 0 when none. */
function bestDiscount(p: CatalogProduct): number {
  return Math.max(0, ...p.variants.map((v) => discountOf(v.pricePesewas, v.compareAtPesewas)?.percent ?? 0));
}

/** Filter, sort and paginate an in-memory product list (bounded upstream). */
export function applyProductQuery(products: CatalogProduct[], query: ProductQuery, source: DataSource): ProductPage {
  const q = normaliseQuery(query.q);
  const pageSize = Math.min(Math.max(query.pageSize ?? DEFAULT_PAGE_SIZE, 1), 48);
  let items = searched(products, q).filter(({ p }) => passes(p, query));

  const sort = query.sort ?? (q ? "relevance" : "name");
  items.sort((a, b) => {
    switch (sort) {
      case "price-asc": return cmpBig(lowestPrice(a.p), lowestPrice(b.p));
      case "price-desc": return cmpBig(lowestPrice(b.p), lowestPrice(a.p));
      case "name": return a.p.name.localeCompare(b.p.name);
      // Rated products first, best average, then most reviews; unrated keep name order.
      case "rating": return (b.p.rating?.average ?? 0) - (a.p.rating?.average ?? 0) || (b.p.rating?.count ?? 0) - (a.p.rating?.count ?? 0) || a.p.name.localeCompare(b.p.name);
      case "discount": return bestDiscount(b.p) - bestDiscount(a.p) || a.p.name.localeCompare(b.p.name);
      default: return b.s - a.s || a.p.name.localeCompare(b.p.name);
    }
  });

  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(query.page ?? 1, 1), pageCount);
  items = items.slice((page - 1) * pageSize, page * pageSize);
  return { items: items.map(({ p }) => p), total, page, pageCount, source };
}

export type FacetOption = { value: string; label: string; count: number };
export type ListingFacets = {
  categories: FacetOption[];
  brands: FacetOption[];
  /** Lowest and highest "from" price among products matching the other filters (minor units). */
  price: { min: bigint; max: bigint } | null;
  /** Products rated at least N stars, for N = 4..1. */
  ratings: { stars: number; count: number }[];
  /** Whether any product has a customer rating yet (the rating filter is hidden until one does). */
  anyRated: boolean;
  inStock: number;
  deals: number;
};

/**
 * Counts for the filter sidebar. Each group counts the products that match the search and every
 * other filter, so a count always equals what the shopper gets by choosing that option.
 */
export function productFacets(products: CatalogProduct[], query: ProductQuery, categoryNames: Map<string, string>): ListingFacets {
  const base = searched(products, normaliseQuery(query.q)).map(({ p }) => p);
  const tally = (skip: FilterKey, key: (p: CatalogProduct) => string | null) => {
    const counts = new Map<string, number>();
    for (const p of base) if (passes(p, query, skip)) { const k = key(p); if (k) counts.set(k, (counts.get(k) ?? 0) + 1); }
    return counts;
  };
  const cats = tally("category", (p) => p.categorySlug);
  const brands = tally("brand", (p) => p.brand);
  const priced = base.filter((p) => passes(p, query, "price")).map((p) => BigInt(lowestPrice(p)));
  const rated = base.filter((p) => passes(p, query, "rating"));
  return {
    categories: [...cats].map(([value, count]) => ({ value, label: categoryNames.get(value) ?? value, count })).sort((a, b) => a.label.localeCompare(b.label)),
    brands: [...brands].map(([value, count]) => ({ value, label: value, count })).sort((a, b) => a.label.localeCompare(b.label)),
    price: priced.length ? { min: priced.reduce((m, x) => (x < m ? x : m)), max: priced.reduce((m, x) => (x > m ? x : m)) } : null,
    ratings: [4, 3, 2, 1].map((stars) => ({ stars, count: rated.filter((p) => (p.rating?.average ?? 0) >= stars).length })),
    anyRated: products.some((p) => p.rating?.count),
    inStock: base.filter((p) => passes(p, query, "stock") && isInStock(p)).length,
    deals: base.filter((p) => passes(p, query, "deals") && isDeal(p)).length,
  };
}

function cmpBig(a: string, b: string): number {
  const d = BigInt(a) - BigInt(b);
  return d < 0n ? -1 : d > 0n ? 1 : 0;
}

/** Group v_product_catalog rows (one per variant) into products. */
export type CatalogRow = {
  product_id: string;
  name: string;
  slug: string;
  description: string | null;
  brand: string | null;
  category_name: string;
  variant_id: string;
  variant_name: string;
  sku: string;
  attributes: Record<string, unknown> | null;
  price_pesewas: number | string;
  compare_at_price_pesewas: number | string | null;
  in_stock: boolean;
  primary_image: string | null;
};

export function groupCatalogRows(rows: CatalogRow[], categorySlugs: Map<string, string>): CatalogProduct[] {
  const byId = new Map<string, CatalogProduct>();
  for (const r of rows) {
    let p = byId.get(r.product_id);
    if (!p) {
      p = {
        id: r.product_id,
        slug: r.slug,
        name: r.name,
        description: r.description,
        brand: r.brand,
        categoryName: r.category_name,
        categorySlug: categorySlugs.get(r.category_name) ?? null,
        imageUrl: safeImageUrl(r.primary_image),
        variants: [],
      };
      byId.set(r.product_id, p);
    }
    p.variants.push({
      id: r.variant_id,
      name: r.variant_name,
      sku: r.sku,
      pricePesewas: String(r.price_pesewas),
      compareAtPesewas: r.compare_at_price_pesewas === null ? null : String(r.compare_at_price_pesewas),
      inStock: r.in_stock,
      attributes: Object.fromEntries(Object.entries(r.attributes ?? {}).map(([k, v]) => [k, String(v)])),
    });
  }
  return [...byId.values()];
}

/** Only absolute https image URLs are rendered until the product-image storage design is approved. */
/** Full-frame 4:3 illustration composed from the owner's renders (see DESIGN_SYSTEM.md, Product imagery). */
export function isIllustration(path: string | null | undefined): boolean {
  return !!path && /^\/products\/illustrations\/[a-z0-9-]+\.webp$/.test(path);
}

/** Representative photo: a licensed scene photo cropped to 4:3 by the image host (see DESIGN_SYSTEM.md, Product imagery). */
export function isRepresentativePhoto(path: string | null | undefined): boolean {
  return !!path && /^https:\/\/images\.unsplash\.com\/photo-[A-Za-z0-9-]+\?(?:[^#]*&)?fit=crop(?:&|$)/.test(path);
}

/** Full-frame 4:3 image shown edge to edge (illustrations and representative photos) rather than a cut-out. */
export function isFullFrame(path: string | null | undefined): boolean {
  return isIllustration(path) || isRepresentativePhoto(path);
}

export function safeImageUrl(path: string | null): string | null {
  if (!path) return null;
  // Starter catalogue photos ship with the site.
  if (/^\/preview\/products\/[a-z0-9-]+\.(?:jpg|png|webp)$/.test(path)) return path;
  // Owner-approved interim illustrations, built from the owner's own product renders.
  if (isIllustration(path)) return path;
  try {
    const u = new URL(path);
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

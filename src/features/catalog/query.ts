import type { CatalogProduct, ProductPage, ProductQuery, DataSource } from "./types";
import { isDeal, isInStock, lowestPrice } from "./types";
import { indexProduct, scoreSearch } from "./search";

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

/** Filter, sort and paginate an in-memory product list (bounded upstream). */
export function applyProductQuery(products: CatalogProduct[], query: ProductQuery, source: DataSource): ProductPage {
  const q = normaliseQuery(query.q);
  const pageSize = Math.min(Math.max(query.pageSize ?? DEFAULT_PAGE_SIZE, 1), 48);
  let items = products
    .filter((p) => !query.category || p.categorySlug === query.category)
    .filter((p) => !query.inStockOnly || isInStock(p))
    .filter((p) => !query.dealsOnly || isDeal(p))
    .map((p) => ({ p, s: scoreProduct(p, q) }))
    .filter(({ s }) => s > 0);

  const sort = query.sort ?? (q ? "relevance" : "name");
  items.sort((a, b) => {
    switch (sort) {
      case "price-asc": return cmpBig(lowestPrice(a.p), lowestPrice(b.p));
      case "price-desc": return cmpBig(lowestPrice(b.p), lowestPrice(a.p));
      case "name": return a.p.name.localeCompare(b.p.name);
      default: return b.s - a.s || a.p.name.localeCompare(b.p.name);
    }
  });

  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(query.page ?? 1, 1), pageCount);
  items = items.slice((page - 1) * pageSize, page * pageSize);
  return { items: items.map(({ p }) => p), total, page, pageCount, source };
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

import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { previewFixturesEnabled } from "@/server/config/flags";
import { FIXTURE_CATEGORIES, FIXTURE_FEATURED_SLUGS, FIXTURE_PRODUCTS } from "../fixtures";
import { applyProductQuery, groupCatalogRows, type CatalogRow } from "../query";
import { isDeal, isInStock, type CatalogCategory, type CatalogProduct, type DataSource, type ProductPage, type ProductQuery } from "../types";

/** Upper bound on catalogue rows read per request (published variants). Revisit with server-side pagination. */
const CATALOG_ROW_LIMIT = 1000;

type Catalog = { products: CatalogProduct[]; categories: CatalogCategory[]; source: DataSource };

/** Seconds a cached catalogue may be served before it is refreshed in the background. */
export const CATALOG_REVALIDATE_SECONDS = 60;

/**
 * Reads the published catalogue through the RLS-protected `v_product_catalog` view and active
 * `categories` as the anonymous role (publishable key, no cookies): it is the same for every
 * visitor, so it is cached and shared across requests and revalidated every minute.
 */
const readLiveCatalog = unstable_cache(
  async (): Promise<Catalog> => {
    const env = getSupabasePublicEnv();
    if (!env) return { products: [], categories: [], source: "live" };
    const supabase = createClient<Database>(env.url, env.publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const [cats, rows] = await Promise.all([
      supabase.from("categories").select("id,name,slug,description,parent_id").eq("is_active", true).order("sort_order").order("name"),
      supabase
        .from("v_product_catalog")
        .select("product_id,name,slug,description,brand,category_name,variant_id,variant_name,sku,attributes,price_pesewas,compare_at_price_pesewas,in_stock,primary_image")
        .order("name")
        .limit(CATALOG_ROW_LIMIT),
    ]);
    if (cats.error || rows.error) {
      throw new Error("The catalogue is temporarily unavailable.");
    }
    const categories: CatalogCategory[] = (cats.data ?? []).map((c) => ({
      id: c.id, name: c.name, slug: c.slug, description: c.description, parentId: c.parent_id,
    }));
    const slugByName = new Map(categories.map((c) => [c.name, c.slug]));
    return { products: groupCatalogRows((rows.data ?? []) as unknown as CatalogRow[], slugByName), categories, source: "live" };
  },
  ["catalog-v1"],
  { revalidate: CATALOG_REVALIDATE_SECONDS, tags: ["catalog"] },
);

/**
 * Published catalogue. Falls back to preview fixtures only when the live catalogue is empty and
 * fixtures are enabled for this (non-production) deployment.
 */
export const loadCatalog = cache(async (): Promise<Catalog> => {
  const live = await readLiveCatalog();
  if (live.products.length === 0 && previewFixturesEnabled()) {
    return { products: FIXTURE_PRODUCTS, categories: FIXTURE_CATEGORIES, source: "preview-fixture" };
  }
  return live;
});

export async function listProducts(query: ProductQuery): Promise<ProductPage> {
  const { products, source } = await loadCatalog();
  return applyProductQuery(products, query, source);
}

export async function listCategories(): Promise<{ categories: CatalogCategory[]; source: DataSource }> {
  const { categories, products, source } = await loadCatalog();
  // Only show categories that currently have published products, so no link leads to an empty page.
  const used = new Set(products.map((p) => p.categorySlug));
  return { categories: categories.filter((c) => used.has(c.slug)), source };
}

export async function getProductBySlug(slug: string): Promise<{ product: CatalogProduct | null; source: DataSource }> {
  const { products, source } = await loadCatalog();
  return { product: products.find((p) => p.slug === slug) ?? null, source };
}

export async function getFeaturedProducts(limit = 8): Promise<{ products: CatalogProduct[]; source: DataSource }> {
  const { products, source } = await loadCatalog();
  // No "featured" flag exists in the schema: in-stock products with photos first, then by name.
  // Sample data follows the order of the design mockups.
  const pinned = source === "preview-fixture" ? FIXTURE_FEATURED_SLUGS : [];
  const rank = (p: CatalogProduct) => {
    const i = pinned.indexOf(p.slug);
    return i >= 0 ? i : pinned.length + (isInStock(p) ? 0 : 2) + (p.imageUrl ? 0 : 1);
  };
  const sorted = [...products].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  return { products: sorted.slice(0, limit), source };
}

/** Products with a real compare-at price above the selling price, in-stock first. */
export async function getDeals(limit = 8): Promise<{ products: CatalogProduct[]; source: DataSource }> {
  const { products, source } = await loadCatalog();
  const deals = products.filter(isDeal).sort((a, b) => Number(isInStock(b)) - Number(isInStock(a)));
  return { products: deals.slice(0, limit), source };
}

export async function getRelatedProducts(product: CatalogProduct, limit = 4): Promise<CatalogProduct[]> {
  const { products } = await loadCatalog();
  return products.filter((p) => p.categorySlug === product.categorySlug && p.id !== product.id).slice(0, limit);
}

/** Current server prices and stock for cart revalidation. Unknown ids are omitted. */
export async function getVariantsByIds(ids: string[]) {
  const { products, source } = await loadCatalog();
  const wanted = new Set(ids.slice(0, 100));
  const result = [];
  for (const p of products) {
    for (const v of p.variants) {
      if (wanted.has(v.id)) result.push({ variantId: v.id, productSlug: p.slug, productName: p.name, variantName: v.name, pricePesewas: v.pricePesewas, inStock: v.inStock });
    }
  }
  return { variants: result, source };
}

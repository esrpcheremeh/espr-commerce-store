import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { previewFixturesEnabled, starterCatalogEnabled } from "@/server/config/flags";
import { MARKET } from "@/config/market";
import { FIXTURE_CATEGORIES, FIXTURE_PRODUCTS } from "../fixtures";
import { specRows } from "../spec-rows";
import { applyProductQuery, productFacets, groupCatalogRows, type ListingFacets, safeImageUrl, type CatalogRow } from "../query";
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
    const [cats, rows, photos, ratings] = await Promise.all([
      supabase.from("categories").select("id,name,slug,description,parent_id,image_path").eq("is_active", true).order("sort_order").order("name"),
      supabase
        .from("v_product_catalog")
        .select("product_id,name,slug,description,brand,category_name,variant_id,variant_name,sku,attributes,price_pesewas,compare_at_price_pesewas,in_stock,primary_image")
        // Only prices in this market's currency: a GHS price is never shown with a dollar sign.
        .eq("currency", MARKET.currency)
        .order("name")
        .limit(CATALOG_ROW_LIMIT),
      // Extra photos for the gallery. Public read is limited by RLS to active products.
      supabase.from("product_images").select("product_id,storage_path,alt_text,sort_order,is_primary").order("sort_order").limit(CATALOG_ROW_LIMIT * 4),
      // Star ratings from customer reviews (visible reviews only).
      supabase.from("v_product_ratings").select("product_id,review_count,average_rating").limit(CATALOG_ROW_LIMIT),
    ]);
    if (cats.error || rows.error) {
      throw new Error("The catalogue is temporarily unavailable.");
    }
    const categories: CatalogCategory[] = (cats.data ?? []).map((c) => ({
      id: c.id, name: c.name, slug: c.slug, description: c.description, parentId: c.parent_id, imageUrl: safeImageUrl(c.image_path),
    }));
    const slugByName = new Map(categories.map((c) => [c.name, c.slug]));
    const products = groupCatalogRows((rows.data ?? []) as unknown as CatalogRow[], slugByName);
    // Photos are an enhancement: if they cannot be read, the primary photo from the view still shows.
    if (!photos.error) attachPhotos(products, photos.data ?? []);
    // Ratings are an enhancement too: without them cards show "No reviews yet".
    if (!ratings.error) attachRatings(products, ratings.data ?? []);
    return { products, categories, source: "live" };
  },
  ["catalog-v2"],
  { revalidate: CATALOG_REVALIDATE_SECONDS, tags: ["catalog"] },
);

type PhotoRow = { product_id: string; storage_path: string; alt_text: string | null; sort_order: number; is_primary: boolean };

/** Adds every stored photo to its product: primary first, then by sort order. Unsafe URLs are skipped. */
export function attachPhotos(products: CatalogProduct[], rows: PhotoRow[]) {
  const byProduct = new Map<string, PhotoRow[]>();
  for (const r of rows) byProduct.set(r.product_id, [...(byProduct.get(r.product_id) ?? []), r]);
  for (const p of products) {
    const list = (byProduct.get(p.id) ?? []).sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order);
    const images = list.flatMap((r) => {
      const src = safeImageUrl(r.storage_path);
      return src ? [{ src, alt: r.alt_text?.trim() || p.name }] : [];
    });
    if (images.length) p.images = images;
  }
}

type RatingRow = { product_id: string | null; review_count: number | null; average_rating: number | null };

/** Adds each product's star rating from its visible reviews. Products without reviews get none. */
export function attachRatings(products: CatalogProduct[], rows: RatingRow[]) {
  const byProduct = new Map(rows.filter((r) => r.product_id && r.review_count && r.average_rating != null).map((r) => [r.product_id!, r]));
  for (const p of products) {
    const r = byProduct.get(p.id);
    if (r) p.rating = { average: Number(r.average_rating), count: r.review_count! };
  }
}

/**
 * Published catalogue. Falls back to the starter catalogue while the live catalogue is empty.
 */
export const loadCatalog = cache(async (): Promise<Catalog> => {
  const live = await readLiveCatalog();
  // The starter catalogue is priced in cedis: outside Ghana it is only for previews and tests.
  const startersFit = MARKET.currency === "GHS" || previewFixturesEnabled();
  if (live.products.length === 0 && starterCatalogEnabled() && startersFit) {
    return { products: FIXTURE_PRODUCTS, categories: FIXTURE_CATEGORIES, source: "preview-fixture" };
  }
  return live;
});

export async function listProducts(query: ProductQuery): Promise<ProductPage> {
  const { products, source } = await loadCatalog();
  return applyProductQuery(products, query, source);
}

/** A listing page with the sidebar's filter counts, from one catalogue read. */
export async function listProductsWithFacets(query: ProductQuery): Promise<{ page: ProductPage; facets: ListingFacets }> {
  const { products, categories, source } = await loadCatalog();
  const names = new Map(categories.map((c) => [c.slug, c.name]));
  return { page: applyProductQuery(products, query, source), facets: productFacets(products, query, names) };
}

export async function listCategories(): Promise<{ categories: CatalogCategory[]; source: DataSource }> {
  const { categories, products, source } = await loadCatalog();
  // Only show categories that currently have published products, so no link leads to an empty page.
  const used = new Set(products.map((p) => p.categorySlug));
  return { categories: categories.filter((c) => used.has(c.slug)), source };
}

export async function getProductBySlug(slug: string): Promise<{ product: CatalogProduct | null; source: DataSource }> {
  const { products, source } = await loadCatalog();
  const product = products.find((p) => p.slug === slug) ?? null;
  if (!product || source !== "live") return { product, source };
  const extras = await readProductExtras(product.id).catch(() => null);
  return { product: extras ? { ...product, ...extras } : product, source };
}

/**
 * Product-page fields kept on `products` (key features, specifications, shipping size), read as
 * the anonymous role (published products only, by RLS) and cached with the catalogue.
 */
const readProductExtras = unstable_cache(
  async (id: string): Promise<Pick<CatalogProduct, "keyFeatures" | "specifications" | "shipping"> | null> => {
    const env = getSupabasePublicEnv();
    if (!env || !/^[0-9a-f-]{36}$/i.test(id)) return null;
    const supabase = createClient<Database>(env.url, env.publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await supabase.from("products")
      .select("key_features,specifications,weight_grams,package_length_mm,package_width_mm,package_height_mm").eq("id", id).maybeSingle();
    if (error || !data) return null;
    return {
      keyFeatures: data.key_features ?? [], specifications: specRows(data.specifications),
      shipping: { weightGrams: data.weight_grams, lengthMm: data.package_length_mm, widthMm: data.package_width_mm, heightMm: data.package_height_mm },
    };
  },
  ["product-extras"],
  { revalidate: CATALOG_REVALIDATE_SECONDS, tags: ["catalog"] },
);

export type CategorySection = { category: CatalogCategory; products: CatalogProduct[] };

/**
 * Homepage sections: each category that has published products, with up to `perCategory` of them.
 * No "featured" flag exists in the schema, so in-stock products with photos come first; ties keep
 * catalogue order (live: by name; sample data: the order of the design mockup).
 */
export async function getCategorySections(perCategory = 4): Promise<{ sections: CategorySection[]; source: DataSource }> {
  const { products, categories, source } = await loadCatalog();
  const rank = (p: CatalogProduct) => (isInStock(p) ? 0 : 2) + (p.imageUrl ? 0 : 1);
  const sections = categories
    .map((category) => ({
      category,
      products: products
        .filter((p) => p.categorySlug === category.slug)
        .map((p, i) => ({ p, i }))
        .sort((a, b) => rank(a.p) - rank(b.p) || a.i - b.i)
        .slice(0, perCategory)
        .map(({ p }) => p),
    }))
    .filter((s) => s.products.length > 0);
  return { sections, source };
}

/** Products with a real compare-at price above the selling price, in-stock first. */
export async function getDeals(limit = 8): Promise<{ products: CatalogProduct[]; source: DataSource }> {
  const { products, source } = await loadCatalog();
  const deals = products.filter(isDeal).sort((a, b) => Number(isInStock(b)) - Number(isInStock(a)));
  return { products: deals.slice(0, limit), source };
}

/** Same-category products, in-stock first, then the catalogue order. */
export async function getRelatedProducts(product: CatalogProduct, limit = 4): Promise<CatalogProduct[]> {
  const { products } = await loadCatalog();
  return products
    .filter((p) => p.categorySlug === product.categorySlug && p.id !== product.id)
    .sort((a, b) => Number(isInStock(b)) - Number(isInStock(a)))
    .slice(0, limit);
}

/** Published products for the given slugs, in the order asked (e.g. "Recently viewed"). Unknown slugs are skipped. */
export async function getProductsBySlugs(slugs: string[]): Promise<CatalogProduct[]> {
  const { products } = await loadCatalog();
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  return slugs.slice(0, 24).flatMap((s) => bySlug.get(s) ?? []);
}

/**
 * Live prices and stock for the cart and checkout: read straight from the database on every call
 * (no cache), so a price change, a sale or a restock shows within seconds. Unknown, archived or
 * other-currency variants are omitted (the cart treats them as no longer available). Previews
 * without a live catalogue use the starter catalogue.
 */
export async function getLiveVariantsByIds(ids: string[]) {
  const env = getSupabasePublicEnv();
  const wanted = [...new Set(ids)].slice(0, 100);
  const { source } = await loadCatalog();
  if (!env || source !== "live" || wanted.length === 0) return getVariantsByIds(wanted);
  const supabase = createClient<Database>(env.url, env.publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase
    .from("v_product_catalog")
    .select("variant_id,variant_name,name,slug,price_pesewas,compare_at_price_pesewas,in_stock")
    .eq("currency", MARKET.currency)
    .in("variant_id", wanted);
  if (error) throw new Error("Prices and stock are temporarily unavailable.");
  const variants = (data ?? []).flatMap((r) =>
    r.variant_id && r.slug && r.name && r.price_pesewas !== null
      ? [{
          variantId: r.variant_id, productSlug: r.slug, productName: r.name, variantName: r.variant_name ?? "",
          pricePesewas: String(r.price_pesewas), compareAtPesewas: r.compare_at_price_pesewas === null ? null : String(r.compare_at_price_pesewas),
          inStock: r.in_stock === true,
        }]
      : [],
  );
  return { variants, source };
}

/** Current server prices and stock from the cached catalogue. Unknown ids are omitted. */
export async function getVariantsByIds(ids: string[]) {
  const { products, source } = await loadCatalog();
  const wanted = new Set(ids.slice(0, 100));
  const result = [];
  for (const p of products) {
    for (const v of p.variants) {
      if (wanted.has(v.id)) result.push({ variantId: v.id, productSlug: p.slug, productName: p.name, variantName: v.name, pricePesewas: v.pricePesewas, compareAtPesewas: v.compareAtPesewas, inStock: v.inStock });
    }
  }
  return { variants: result, source };
}

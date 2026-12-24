import "server-only";
import { safeImageUrl } from "../query";
import type { AdminContext } from "@/server/auth/viewer";
import { FIXTURE_CATEGORIES, FIXTURE_PRODUCTS } from "../fixtures";
import type { CatalogEntry } from "../product-codes";
import { specRows } from "../spec-rows";

export type AdminProductRow = {
  id: string; name: string; slug: string; status: "draft" | "active" | "archived"; category: string; brand: string | null; variants: number; minPricePesewas: string; stock: number; updatedAt: string | null;
  /** Cover photo, if any. */
  image: string | null;
  /** The only option of a product without options: its price and stock can be changed from the list. */
  single: { variantId: string; pricePesewas: string; compareAtPesewas: string | null; stock: number } | null;
};
export type AdminCategoryRow = { id: string; name: string; slug: string; parent: string | null; active: boolean; products: number; sortOrder: number };

const PAGE_SIZE = 20;

/** Admin catalogue (all statuses, admin RLS). */
/** Starter products still in the live catalogue (0 in preview mode, where nothing can be removed). */
export async function countStarterProducts(ctx: AdminContext): Promise<number> {
  if (ctx.mode === "preview") return 0;
  const { count } = await ctx.supabase.from("products").select("id", { count: "exact", head: true }).eq("is_starter", true);
  return count ?? 0;
}

/** Product photos still loaded from another site or from the app's built-in pictures (not our storage). */
export async function countOutsidePhotos(ctx: AdminContext): Promise<number> {
  if (ctx.mode === "preview") return 0;
  const { count } = await ctx.supabase.from("product_images").select("id", { count: "exact", head: true }).not("storage_path", "like", "%/object/public/product-photos/%");
  return count ?? 0;
}

export async function listAdminProducts(ctx: AdminContext, opts: { q?: string; status?: string; page?: number }) {
  const page = Math.max(1, opts.page ?? 1);
  const status = ["draft", "active", "archived"].includes(opts.status ?? "") ? opts.status : undefined;
  const q = opts.q?.trim().slice(0, 80);
  if (ctx.mode === "preview") {
    const all: AdminProductRow[] = FIXTURE_PRODUCTS.map((p, i) => ({
      id: p.id, name: p.name, slug: p.slug, status: "active" as const, category: p.categoryName, brand: p.brand, variants: p.variants.length,
      minPricePesewas: p.variants.reduce((m, v) => (BigInt(v.pricePesewas) < BigInt(m) ? v.pricePesewas : m), p.variants[0]!.pricePesewas),
      stock: p.variants.reduce((s, v, j) => s + (v.inStock ? 4 + ((i * 7 + j * 5) % 40) : 0), 0), updatedAt: null,
      image: p.imageUrl ?? null,
      single: p.variants.length === 1 ? { variantId: p.variants[0]!.id, pricePesewas: p.variants[0]!.pricePesewas, compareAtPesewas: p.variants[0]!.compareAtPesewas ?? null, stock: p.variants[0]!.inStock ? 4 + ((i * 7) % 40) : 0 } : null,
    })).filter((p) => (!status || p.status === status) && (!q || p.name.toLowerCase().includes(q.toLowerCase())));
    return { rows: all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total: all.length, page, pageCount: Math.max(1, Math.ceil(all.length / PAGE_SIZE)) };
  }
  let query = ctx.supabase
    .from("products")
    .select("id,name,slug,status,brand,updated_at,categories(name),product_variants(id,price_pesewas,compare_at_price_pesewas,stock_quantity,is_active),product_images(storage_path,is_primary,sort_order)", { count: "exact" })
    .order("updated_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (status) query = query.eq("status", status);
  if (q) query = query.ilike("name", `%${q.replace(/[%_\\]/g, "")}%`);
  const { data, count, error } = await query;
  if (error) throw new Error("Products are temporarily unavailable.");
  const rows: AdminProductRow[] = (data ?? []).map((p) => {
    const variants = (p.product_variants ?? []).filter((v) => v.is_active);
    const photos = [...(p.product_images ?? [])].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order);
    const only = variants.length === 1 ? variants[0]! : null;
    return {
      id: p.id, name: p.name, slug: p.slug, status: p.status as AdminProductRow["status"], category: (p.categories as { name: string } | null)?.name ?? "—", brand: p.brand,
      variants: variants.length, minPricePesewas: String(variants.reduce((m, v) => Math.min(m, v.price_pesewas), variants[0]?.price_pesewas ?? 0)),
      stock: variants.reduce((s, v) => s + v.stock_quantity, 0), updatedAt: p.updated_at,
      image: photos[0]?.storage_path ?? null,
      single: only ? { variantId: only.id, pricePesewas: String(only.price_pesewas), compareAtPesewas: only.compare_at_price_pesewas === null ? null : String(only.compare_at_price_pesewas), stock: only.stock_quantity } : null,
    };
  });
  return { rows, total: count ?? rows.length, page, pageCount: Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE)) };
}

export type AdminProductDetail = {
  id: string; name: string; slug: string; status: string; categoryId: string | null; brand: string | null; description: string | null;
  keyFeatures: string[]; specifications: { name: string; value: string }[]; sourceUrl: string | null;
  weightGrams: number | null; packageMm: [number | null, number | null, number | null];
  variants: { id: string; name: string; sku: string; pricePesewas: string; compareAtPesewas: string | null; costPesewas: string | null; stock: number; threshold: number; active: boolean; attributes: Record<string, string> }[];
  photos: { id: string; src: string; alt: string; isPrimary: boolean }[];
};

export async function getAdminProduct(ctx: AdminContext, id: string): Promise<AdminProductDetail | null> {
  if (ctx.mode === "preview") {
    const p = FIXTURE_PRODUCTS.find((f) => f.id === id);
    if (!p) return null;
    return {
      id: p.id, name: p.name, slug: p.slug, status: "active", categoryId: FIXTURE_CATEGORIES.find((c) => c.slug === p.categorySlug)?.id ?? null, brand: p.brand, description: p.description,
      keyFeatures: [], specifications: [], sourceUrl: null, weightGrams: null, packageMm: [null, null, null],
      variants: p.variants.map((v) => ({ id: v.id, name: v.name, sku: v.sku, pricePesewas: v.pricePesewas, compareAtPesewas: v.compareAtPesewas, costPesewas: null, stock: v.inStock ? 10 : 0, threshold: 5, active: true, attributes: v.attributes })),
      photos: [],
    };
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await ctx.supabase.from("products").select("id,name,slug,status,category_id,brand,description,key_features,specifications,source_url,weight_grams,package_length_mm,package_width_mm,package_height_mm,product_variants(id,name,sku,price_pesewas,compare_at_price_pesewas,stock_quantity,low_stock_threshold,is_active,attributes,created_at),product_images(id,storage_path,alt_text,is_primary,sort_order)").eq("id", id).maybeSingle();
  if (error) throw new Error("This product is temporarily unavailable.");
  if (!data) return null;
  // Latest recorded cost per option (admin-only table; history is append-only).
  const variantIds = (data.product_variants ?? []).map((v) => v.id);
  const costs = new Map<string, string>();
  if (variantIds.length) {
    const { data: rows } = await ctx.supabase.from("variant_costs").select("variant_id,unit_cost_pesewas,set_at,id").in("variant_id", variantIds).order("set_at", { ascending: false }).order("id", { ascending: false });
    for (const r of rows ?? []) if (!costs.has(r.variant_id)) costs.set(r.variant_id, String(r.unit_cost_pesewas));
  }
  return {
    id: data.id, name: data.name, slug: data.slug, status: data.status, categoryId: data.category_id, brand: data.brand, description: data.description,
    keyFeatures: data.key_features ?? [], specifications: specRows(data.specifications), sourceUrl: data.source_url,
    weightGrams: data.weight_grams, packageMm: [data.package_length_mm, data.package_width_mm, data.package_height_mm],
    variants: [...(data.product_variants ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.sku.localeCompare(b.sku)).map((v) => ({
      id: v.id, name: v.name, sku: v.sku, pricePesewas: String(v.price_pesewas), compareAtPesewas: v.compare_at_price_pesewas === null ? null : String(v.compare_at_price_pesewas), costPesewas: costs.get(v.id) ?? null,
      stock: v.stock_quantity, threshold: v.low_stock_threshold, active: v.is_active, attributes: stringAttributes(v.attributes),
    })),
    photos: [...(data.product_images ?? [])].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)
      .map((i) => ({ id: i.id, src: safeImageUrl(i.storage_path) ?? "", alt: i.alt_text ?? data.name, isPrimary: i.is_primary })).filter((i) => i.src),
  };
}

export async function listAdminCategories(ctx: AdminContext): Promise<AdminCategoryRow[]> {
  if (ctx.mode === "preview") {
    return FIXTURE_CATEGORIES.map((c, i) => ({ id: c.id, name: c.name, slug: c.slug, parent: null, active: true, products: FIXTURE_PRODUCTS.filter((p) => p.categorySlug === c.slug).length, sortOrder: i }));
  }
  const { data, error } = await ctx.supabase.from("categories").select("id,name,slug,parent_id,is_active,sort_order,products(count)").order("sort_order").order("name");
  if (error) throw new Error("Categories are temporarily unavailable.");
  const names = new Map((data ?? []).map((c) => [c.id, c.name]));
  return (data ?? []).map((c) => ({
    id: c.id, name: c.name, slug: c.slug, parent: c.parent_id ? names.get(c.parent_id) ?? null : null, active: c.is_active, sortOrder: c.sort_order,
    products: Number((c.products as unknown as { count: number }[] | null)?.[0]?.count ?? 0),
  }));
}

function stringAttributes(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return Object.fromEntries(Object.entries(raw as Record<string, unknown>).map(([k, v]) => [k, String(v)]));
}

/** What the product editor suggests from: every product (all statuses), brands in use and option values per category. */
export type EditorCatalog = { entries: CatalogEntry[]; brands: string[]; values: Record<string, Record<string, string[]>> };

export async function getEditorCatalog(ctx: AdminContext): Promise<EditorCatalog> {
  type Row = { id: string; name: string; slug: string; brand: string | null; category_id: string | null; status: string; product_variants: { sku: string; attributes: unknown }[] | null };
  let rows: Row[];
  if (ctx.mode === "preview") {
    rows = FIXTURE_PRODUCTS.map((p) => ({
      id: p.id, name: p.name, slug: p.slug, brand: p.brand, status: "active",
      category_id: FIXTURE_CATEGORIES.find((c) => c.slug === p.categorySlug)?.id ?? null,
      product_variants: p.variants.map((v) => ({ sku: v.sku, attributes: v.attributes })),
    }));
  } else {
    const { data, error } = await ctx.supabase.from("products").select("id,name,slug,brand,category_id,status,product_variants(sku,attributes)").order("name").limit(5000);
    if (error) throw new Error("Products are temporarily unavailable.");
    rows = (data ?? []) as Row[];
  }
  const brands = new Map<string, string>();
  const values: EditorCatalog["values"] = {};
  for (const r of rows) {
    if (r.brand?.trim()) brands.set(r.brand.trim().toLowerCase(), r.brand.trim());
    if (!r.category_id) continue;
    const forCategory = (values[r.category_id] ??= {});
    for (const v of r.product_variants ?? []) for (const [k, val] of Object.entries(stringAttributes(v.attributes))) {
      const list = (forCategory[k] ??= []);
      if (val && !list.includes(val)) list.push(val);
    }
  }
  for (const c of Object.values(values)) for (const list of Object.values(c)) list.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  return {
    entries: rows.map((r) => ({ id: r.id, name: r.name, slug: r.slug, brand: r.brand, categoryId: r.category_id, status: r.status, skus: (r.product_variants ?? []).map((v) => v.sku) })),
    brands: [...brands.values()].sort((a, b) => a.localeCompare(b)),
    values,
  };
}

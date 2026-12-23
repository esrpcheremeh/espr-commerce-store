"use server";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { getAdminContext } from "@/server/auth/viewer";
import { toGrams, toMillimetres } from "./shipping-units";
import { parseMoneyToMinor } from "@/lib/money/format";
import { MARKET } from "@/config/market";
import { DetailsSchema, VariantSchema, issuesToErrors, type FieldErrors } from "./product-schema";
import { PHOTO_BUCKET, isProductPhotoPath } from "./photo-upload";

export type ProductSaveResult = {
  ok: boolean; message: string; id?: string;
  fieldErrors?: FieldErrors;
  /** Problems per option, keyed by the option's browser key. */
  variantErrors?: Record<string, FieldErrors>;
  /** Database ids of options created by this save, keyed by browser key. */
  variantIds?: Record<string, string>;
  /** Stock after this save, keyed by browser key (only for options whose counted stock was recorded). */
  stock?: Record<string, number>;
};
export type PhotoActionResult = { ok: boolean; message: string; /** The saved photo, for an upload. */ photo?: { id: string; src: string; alt: string } };

const Id = z.uuid();

async function live() {
  const ctx = await getAdminContext();
  return ctx.mode === "live" ? ctx : null;
}

/** Store pages, cards and the admin lists show the change straight away. */
function refresh(productId: string, slug?: string) {
  updateTag("catalog");
  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${productId}/edit`);
  if (slug) revalidatePath(`/products/${slug}`);
}

const SaveInput = z.object({
  product: z.unknown(),
  variants: z.array(z.object({ key: z.string().min(1).max(40), id: z.uuid().optional() }).passthrough()).max(50),
  removed: z.array(z.uuid()).max(50),
  /** Explicit saves (Review, Save as draft, Publish) record counted stock; background autosave never does. */
  recordStock: z.boolean(),
});

/**
 * Saves the product editor as a draft: the product's fields and every option that is complete.
 * New products are always created as drafts (publishing is a separate, explicit step). Options with
 * problems are skipped and reported. Counted stock is recorded as an inventory movement (with a reason)
 * through the audited adjustment function, once per count: the difference from the stock the admin saw,
 * so sales made meanwhile are kept.
 */
export async function saveProductDraft(input: unknown, id?: string): Promise<ProductSaveResult> {
  const ctx = await live();
  if (!ctx) return { ok: false, message: "Sign in with an admin account to do this." };
  if (id !== undefined && !Id.safeParse(id).success) return { ok: false, message: "Unknown product." };
  const shape = SaveInput.safeParse(input);
  if (!shape.success) return { ok: false, message: "Not saved. Please try again." };
  const details = DetailsSchema.safeParse(shape.data.product);
  if (!details.success) return { ok: false, message: "Please check the highlighted fields.", fieldErrors: issuesToErrors(details.error.issues) };
  const d = details.data;
  const product = {
    name: d.name, slug: d.slug, category_id: d.categoryId, brand: d.brand || null, description: d.description.trim() || null,
    key_features: d.keyFeatures.map((f) => f.trim()).filter(Boolean),
    specifications: d.specifications.map((s) => ({ name: s.name.trim(), value: s.value.trim() })).filter((s) => s.name && s.value),
    weight_grams: toGrams(d.weight) ?? null, package_length_mm: toMillimetres(d.length) ?? null,
    package_width_mm: toMillimetres(d.width) ?? null, package_height_mm: toMillimetres(d.height) ?? null,
    ...(d.sourceUrl !== undefined ? { source_url: d.sourceUrl || null } : {}),
  };

  let productId = id;
  let oldSlug: string | undefined;
  if (!productId) {
    const { data, error } = await ctx.supabase.from("products").insert({ ...product, status: "draft" }).select("id").single();
    if (error || !data) return productRefusal(error);
    productId = data.id;
  } else {
    const { data: current } = await ctx.supabase.from("products").select("slug").eq("id", productId).maybeSingle();
    if (!current) return { ok: false, message: "Unknown product." };
    oldSlug = current.slug;
    const { error } = await ctx.supabase.from("products").update(product).eq("id", productId);
    if (error) return productRefusal(error);
  }

  const variantErrs: Record<string, FieldErrors> = {};
  const variantIds: Record<string, string> = {};
  const seenSkus = new Set<string>();
  const saved: { key: string; id: string; count: string; seen: number; stockKey?: string }[] = [];
  const costs: { key: string; id: string; cost: number }[] = [];
  for (const raw of shape.data.variants) {
    const parsed = VariantSchema.safeParse(raw);
    if (!parsed.success) { variantErrs[raw.key] = issuesToErrors(parsed.error.issues); continue; }
    const v = parsed.data;
    const sku = v.sku.trim().toUpperCase();
    if (seenSkus.has(sku)) { variantErrs[raw.key] = { sku: "Two options have this SKU" }; continue; }
    seenSkus.add(sku);
    const compare = v.compareAt.trim() ? Number(parseMoneyToMinor(v.compareAt) ?? 0n) : null;
    const attributes = Object.fromEntries(Object.entries(v.attributes).map(([k, val]) => [k.trim(), val.trim()]).filter(([k, val]) => k && val));
    const row = { name: v.name.trim(), sku, price_pesewas: Number(parseMoneyToMinor(v.price) ?? 0n), compare_at_price_pesewas: compare, low_stock_threshold: Number(v.threshold), attributes };
    if (raw.id) {
      const { data, error } = await ctx.supabase.from("product_variants").update(row).eq("id", raw.id).eq("product_id", productId).select("id").maybeSingle();
      if (error || !data) { variantErrs[raw.key] = variantRefusal(error); continue; }
      saved.push({ key: raw.key, id: raw.id, count: v.stockCount, seen: v.stock ?? 0, stockKey: v.stockKey });
      if (v.cost?.trim()) costs.push({ key: raw.key, id: raw.id, cost: Number(parseMoneyToMinor(v.cost) ?? 0n) });
    } else {
      const { data, error } = await ctx.supabase.from("product_variants").insert({ ...row, product_id: productId, currency: MARKET.currency, stock_quantity: 0, is_active: true }).select("id").single();
      if (error || !data) { variantErrs[raw.key] = variantRefusal(error); continue; }
      variantIds[raw.key] = data.id;
      saved.push({ key: raw.key, id: data.id, count: v.stockCount, seen: 0, stockKey: v.stockKey });
      if (v.cost?.trim()) costs.push({ key: raw.key, id: data.id, cost: Number(parseMoneyToMinor(v.cost) ?? 0n) });
    }
  }

  // Costs are append-only history (admins only): record a new entry only when the cost changed.
  if (costs.length) {
    const { data: latest } = await ctx.supabase.from("variant_costs").select("variant_id,unit_cost_pesewas").in("variant_id", costs.map((c) => c.id)).order("set_at", { ascending: false }).order("id", { ascending: false });
    const current = new Map<string, number>();
    for (const r of latest ?? []) if (!current.has(r.variant_id)) current.set(r.variant_id, r.unit_cost_pesewas);
    const changed = costs.filter((c) => current.get(c.id) !== c.cost);
    if (changed.length) {
      const { error } = await ctx.supabase.from("variant_costs").insert(changed.map((c) => ({ variant_id: c.id, unit_cost_pesewas: c.cost, set_by: ctx.viewer.userId })));
      if (error) for (const c of changed) variantErrs[c.key] = { ...variantErrs[c.key], cost: "Cost not saved. Please try again." };
    }
  }

  // Removed options: deleted when nothing refers to them, otherwise hidden (order history keeps them).
  for (const vid of shape.data.removed) {
    const { error } = await ctx.supabase.from("product_variants").delete().eq("id", vid).eq("product_id", productId);
    if (error) await ctx.supabase.from("product_variants").update({ is_active: false }).eq("id", vid).eq("product_id", productId);
  }

  const stock: Record<string, number> = {};
  const counted = shape.data.recordStock ? saved.filter((s) => s.count !== "" && Number(s.count) !== s.seen) : [];
  for (const s of counted) {
    const ok = await recordStockCount(ctx, s.id, Number(s.count), s.seen, s.stockKey ?? "first", "product editor");
    if (!ok) variantErrs[s.key] = { ...variantErrs[s.key], stockCount: "Stock not recorded. Please try again." };
  }
  if (counted.length) {
    const { data: after } = await ctx.supabase.from("product_variants").select("id,stock_quantity").eq("product_id", productId);
    const byId = new Map((after ?? []).map((r) => [r.id, r.stock_quantity]));
    for (const s of counted) if (byId.has(s.id) && !variantErrs[s.key]?.stockCount) stock[s.key] = byId.get(s.id)!;
  }

  refresh(productId, d.slug);
  if (oldSlug && oldSlug !== d.slug) revalidatePath(`/products/${oldSlug}`);
  const problems = Object.keys(variantErrs).length;
  return {
    ok: problems === 0, id: productId, variantIds, stock,
    variantErrors: problems ? variantErrs : undefined,
    message: problems ? "Saved. Some options need attention." : "Draft saved.",
  };
}

type LiveCtx = NonNullable<Awaited<ReturnType<typeof live>>>;

/**
 * The one path for a counted stock figure: the difference from the stock the admin saw is recorded
 * through the audited adjustment function (a restock for a first count, otherwise an adjustment), once
 * per key, so sales made meanwhile are kept and a repeated save records nothing twice.
 */
async function recordStockCount(ctx: LiveCtx, variantId: string, count: number, seen: number, key: string, where: string): Promise<boolean> {
  const delta = count - seen;
  if (delta === 0) return true;
  const first = seen === 0 && delta > 0;
  const { error } = await ctx.supabase.rpc("adjust_inventory", {
    p_variant_id: variantId, p_movement_type: first ? "restock" : "adjustment", p_quantity_delta: delta,
    p_idempotency_key: `stock:${variantId}:${key}`, p_reason: first ? "Opening stock" : `Stock count (${where})`,
  });
  return !error;
}

export type QuickEditResult = { ok: boolean; message: string; pricePesewas?: string; stock?: number };
const Count = z.number().int().min(0).max(99999);
const CountKey = z.string().regex(/^[a-z0-9]{1,40}$/);

/** Products list: a new price for a product's only option (the original price must stay higher). */
export async function quickSetPrice(variantId: unknown, price: unknown): Promise<QuickEditResult> {
  const ctx = await live();
  if (!ctx) return { ok: false, message: "Sign in with an admin account to do this." };
  if (!Id.safeParse(variantId).success || typeof price !== "string") return { ok: false, message: "Unknown product." };
  const minor = parseMoneyToMinor(price);
  if (minor === null || minor === undefined || minor <= 0n || minor > 99_999_999n) return { ok: false, message: `Enter a price, e.g. 125.50` };
  const { data: v } = await ctx.supabase.from("product_variants").select("product_id,compare_at_price_pesewas,products(slug)").eq("id", variantId as string).maybeSingle();
  if (!v) return { ok: false, message: "Unknown product." };
  if (v.compare_at_price_pesewas !== null && minor >= BigInt(v.compare_at_price_pesewas)) return { ok: false, message: "Must be lower than the original price. Change both in the editor." };
  const { error } = await ctx.supabase.from("product_variants").update({ price_pesewas: Number(minor) }).eq("id", variantId as string);
  if (error) return { ok: false, message: "Price not saved. Please try again." };
  refresh(v.product_id, (v.products as { slug: string } | null)?.slug);
  return { ok: true, message: "Price saved.", pricePesewas: minor.toString() };
}

/** Products list: a counted stock figure for a product's only option, recorded as an inventory movement. */
export async function quickSetStock(variantId: unknown, count: unknown, seen: unknown, key: unknown): Promise<QuickEditResult> {
  const ctx = await live();
  if (!ctx) return { ok: false, message: "Sign in with an admin account to do this." };
  if (!Id.safeParse(variantId).success || !Count.safeParse(count).success || !Count.safeParse(seen).success || !CountKey.safeParse(key).success) return { ok: false, message: "Enter a whole number." };
  const { data: v } = await ctx.supabase.from("product_variants").select("product_id,products(slug)").eq("id", variantId as string).maybeSingle();
  if (!v) return { ok: false, message: "Unknown product." };
  if (!(await recordStockCount(ctx, variantId as string, count as number, seen as number, key as string, "products list"))) return { ok: false, message: "Stock not recorded. Please try again." };
  const { data: after } = await ctx.supabase.from("product_variants").select("stock_quantity").eq("id", variantId as string).maybeSingle();
  refresh(v.product_id, (v.products as { slug: string } | null)?.slug);
  return { ok: true, message: "Stock recorded.", stock: after?.stock_quantity ?? (count as number) };
}

/** Publishes, unpublishes or archives a product. The database refuses to publish without a photo. */
export async function setProductStatus(id: string, status: "draft" | "active" | "archived"): Promise<ProductSaveResult> {
  const ctx = await live();
  if (!ctx) return { ok: false, message: "Sign in with an admin account to do this." };
  if (!Id.safeParse(id).success || !["draft", "active", "archived"].includes(status)) return { ok: false, message: "Unknown product." };
  const { data: p } = await ctx.supabase.from("products").select("slug,product_variants(is_active,price_pesewas)").eq("id", id).maybeSingle();
  if (!p) return { ok: false, message: "Unknown product." };
  if (status === "active" && !(p.product_variants ?? []).some((v) => v.is_active && v.price_pesewas > 0)) return { ok: false, message: "Add at least one option with a price before publishing." };
  const { error } = await ctx.supabase.from("products").update({ status }).eq("id", id);
  if (error) return { ok: false, message: /photo before it is published/.test(error.message) ? "Add a photo before publishing." : "Not saved. Please try again." };
  refresh(id, p.slug);
  return { ok: true, id, message: status === "active" ? "Published. The product is now in the store." : status === "archived" ? "Archived." : "Moved to drafts. The product is hidden from the store." };
}

function productRefusal(error: { code?: string; message?: string } | null): ProductSaveResult {
  if (error?.code === "23505") return { ok: false, message: "Please check the highlighted fields.", fieldErrors: { slug: "Another product already uses this URL" } };
  return { ok: false, message: "Not saved. Please try again." };
}

function variantRefusal(error: { code?: string; message?: string } | null): FieldErrors {
  if (error?.code === "23505") return { sku: "Another product already uses this SKU" };
  return { name: "Not saved. Please try again." };
}

/** Links a photo the browser has just uploaded to the product. The first photo becomes the main one. */
export async function addProductPhoto(productId: string, path: string): Promise<PhotoActionResult> {
  const ctx = await live();
  if (!ctx) return { ok: false, message: "Sign in with an admin account to do this." };
  if (!Id.safeParse(productId).success || !isProductPhotoPath(productId, path)) return { ok: false, message: "That upload could not be used." };
  const folder = path.slice(0, path.indexOf("/"));
  const file = path.slice(path.indexOf("/") + 1);
  const { data: listed } = await ctx.supabase.storage.from(PHOTO_BUCKET).list(folder, { search: file, limit: 1 });
  if (!listed?.some((o) => o.name === file)) return { ok: false, message: "The upload did not finish. Please try again." };
  const { data: product } = await ctx.supabase.from("products").select("name,slug,product_images(sort_order,is_primary)").eq("id", productId).maybeSingle();
  if (!product) return { ok: false, message: "Unknown product." };
  const photos = product.product_images ?? [];
  const url = ctx.supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
  const { data: row, error } = await ctx.supabase.from("product_images").insert({
    product_id: productId, storage_path: url, alt_text: product.name,
    sort_order: photos.reduce((m, p) => Math.max(m, p.sort_order + 1), 0), is_primary: !photos.some((p) => p.is_primary),
  }).select("id").single();
  if (error || !row) return { ok: false, message: "Photo not saved. Please try again." };
  refresh(productId, product.slug);
  return { ok: true, message: "Photo added.", photo: { id: row.id, src: url, alt: product.name } };
}

/** Removes a photo. A published product keeps at least one (database rule). */
export async function removeProductPhoto(imageId: string): Promise<PhotoActionResult> {
  const ctx = await live();
  if (!ctx) return { ok: false, message: "Sign in with an admin account to do this." };
  if (!Id.safeParse(imageId).success) return { ok: false, message: "Unknown photo." };
  const { data: img } = await ctx.supabase.from("product_images").select("product_id,storage_path,is_primary,products(slug)").eq("id", imageId).maybeSingle();
  if (!img) return { ok: false, message: "Unknown photo." };
  const { error } = await ctx.supabase.from("product_images").delete().eq("id", imageId);
  if (error) return { ok: false, message: /keep at least one photo/.test(error.message) ? "A product in the store needs at least one photo. Add another first, or set it to Draft." : "Not removed. Please try again." };
  // The stored file is shared through the media library: delete it only when no product uses it any more.
  const marker = `/object/public/${PHOTO_BUCKET}/`;
  const at = img.storage_path.indexOf(marker);
  if (at >= 0) {
    const { count } = await ctx.supabase.from("product_images").select("id", { count: "exact", head: true }).eq("storage_path", img.storage_path);
    if (count === 0) await ctx.supabase.storage.from(PHOTO_BUCKET).remove([decodeURIComponent(img.storage_path.slice(at + marker.length))]);
  }
  if (img.is_primary) {
    const { data: next } = await ctx.supabase.from("product_images").select("id").eq("product_id", img.product_id).order("sort_order").limit(1).maybeSingle();
    if (next) await ctx.supabase.from("product_images").update({ is_primary: true }).eq("id", next.id);
  }
  refresh(img.product_id, img.products?.slug);
  return { ok: true, message: "Photo removed." };
}

/** Moves a photo one place earlier (-1) or later (1) in the gallery. The main photo stays first. */
export async function moveProductPhoto(imageId: string, direction: -1 | 1): Promise<PhotoActionResult> {
  const ctx = await live();
  if (!ctx) return { ok: false, message: "Sign in with an admin account to do this." };
  if (!Id.safeParse(imageId).success || (direction !== -1 && direction !== 1)) return { ok: false, message: "Unknown photo." };
  const { data: img } = await ctx.supabase.from("product_images").select("product_id,products(slug)").eq("id", imageId).maybeSingle();
  if (!img) return { ok: false, message: "Unknown photo." };
  const { data: all } = await ctx.supabase.from("product_images").select("id,is_primary,sort_order").eq("product_id", img.product_id);
  const order = [...(all ?? [])].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order);
  const from = order.findIndex((p) => p.id === imageId);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= order.length) return { ok: true, message: "" };
  [order[from], order[to]] = [order[to]!, order[from]!];
  // One main photo per product (unique index): clear the others first, then mark the first one.
  for (const [i, p] of order.entries()) {
    if (i === 0) continue;
    const { error } = await ctx.supabase.from("product_images").update({ sort_order: i, is_primary: false }).eq("id", p.id);
    if (error) return { ok: false, message: "Not saved. Please try again." };
  }
  const { error } = await ctx.supabase.from("product_images").update({ sort_order: 0, is_primary: true }).eq("id", order[0]!.id);
  if (error) return { ok: false, message: "Not saved. Please try again." };
  refresh(img.product_id, img.products?.slug);
  return { ok: true, message: to === 0 ? "Main photo updated." : "Photo moved." };
}

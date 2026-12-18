"use server";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { getAdminContext } from "@/server/auth/viewer";
import { parseMoneyToMinor } from "@/lib/money/format";
import { MARKET } from "@/config/market";
import { ProductSchema, type ProductFormValues } from "./product-schema";
import { PHOTO_BUCKET, isProductPhotoPath } from "./photo-upload";

export type ProductSaveResult = { ok: boolean; message: string; id?: string; fieldErrors?: Partial<Record<keyof ProductFormValues, string>> };
export type PhotoActionResult = { ok: boolean; message: string };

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

/** Creates a product with its first option, or saves changes to both. New products start without stock (Inventory adds it). */
export async function saveProduct(input: unknown, id?: string): Promise<ProductSaveResult> {
  const ctx = await live();
  if (!ctx) return { ok: false, message: "Sign in with an admin account to do this." };
  if (id !== undefined && !Id.safeParse(id).success) return { ok: false, message: "Unknown product." };
  const parsed = ProductSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: ProductSaveResult["fieldErrors"] = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path[0] as keyof ProductFormValues] ??= issue.message;
    return { ok: false, message: "Please check the highlighted fields.", fieldErrors };
  }
  const v = parsed.data;
  const price = Number(parseMoneyToMinor(v.price) ?? 0n);
  const product = { name: v.name.trim(), slug: v.slug, category_id: v.categoryId, brand: v.brand.trim() || null, description: v.description.trim() || null };
  const variant = { name: v.variantName.trim(), sku: v.sku.trim().toUpperCase(), price_pesewas: price, low_stock_threshold: Number(v.threshold) };

  if (!id) {
    // A product needs a photo before it is published (database rule), so new products start as drafts.
    const { data, error } = await ctx.supabase.from("products").insert({ ...product, status: "draft" }).select("id").single();
    if (error || !data) return refusal(error);
    const { error: vErr } = await ctx.supabase.from("product_variants").insert({ ...variant, product_id: data.id, currency: MARKET.currency, stock_quantity: 0, is_active: true, attributes: {} });
    if (vErr) {
      await ctx.supabase.from("products").delete().eq("id", data.id);
      return refusal(vErr);
    }
    refresh(data.id);
    return { ok: true, id: data.id, message: v.status === "active" ? "Saved as a draft. Add a photo, then set it to Active." : "Product created. Add a photo next." };
  }

  const { data: current, error: readErr } = await ctx.supabase.from("products").select("slug,product_variants(id)").eq("id", id).maybeSingle();
  if (readErr || !current) return { ok: false, message: "Unknown product." };
  const { error } = await ctx.supabase.from("products").update({ ...product, status: v.status }).eq("id", id);
  if (error) return refusal(error);
  const first = current.product_variants?.[0]?.id;
  const { error: vErr } = first
    ? await ctx.supabase.from("product_variants").update(variant).eq("id", first)
    : await ctx.supabase.from("product_variants").insert({ ...variant, product_id: id, currency: MARKET.currency, stock_quantity: 0, is_active: true, attributes: {} });
  if (vErr) return refusal(vErr);
  refresh(id, v.slug);
  if (current.slug !== v.slug) revalidatePath(`/products/${current.slug}`);
  return { ok: true, id, message: "Changes saved." };
}

function refusal(error: { code?: string; message?: string } | null): ProductSaveResult {
  const msg = error?.message ?? "";
  if (error?.code === "23505" && /sku/i.test(msg)) return { ok: false, message: "Please check the highlighted fields.", fieldErrors: { sku: "Another product already uses this SKU" } };
  if (error?.code === "23505") return { ok: false, message: "Please check the highlighted fields.", fieldErrors: { slug: "Another product already uses this URL" } };
  if (/photo before it is published/.test(msg)) return { ok: false, message: "Please check the highlighted fields.", fieldErrors: { status: "Add a photo before setting it to Active" } };
  return { ok: false, message: "Not saved. Please try again." };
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
  const { error } = await ctx.supabase.from("product_images").insert({
    product_id: productId, storage_path: url, alt_text: product.name,
    sort_order: photos.reduce((m, p) => Math.max(m, p.sort_order + 1), 0), is_primary: !photos.some((p) => p.is_primary),
  });
  if (error) return { ok: false, message: "Photo not saved. Please try again." };
  refresh(productId, product.slug);
  return { ok: true, message: "Photo added." };
}

/** Makes one photo the main photo (shown on cards and first in the gallery). */
export async function setMainPhoto(imageId: string): Promise<PhotoActionResult> {
  const ctx = await live();
  if (!ctx) return { ok: false, message: "Sign in with an admin account to do this." };
  if (!Id.safeParse(imageId).success) return { ok: false, message: "Unknown photo." };
  const { data: img } = await ctx.supabase.from("product_images").select("product_id,products(slug)").eq("id", imageId).maybeSingle();
  if (!img) return { ok: false, message: "Unknown photo." };
  const { error: e1 } = await ctx.supabase.from("product_images").update({ is_primary: false }).eq("product_id", img.product_id).neq("id", imageId);
  const { error: e2 } = await ctx.supabase.from("product_images").update({ is_primary: true, sort_order: -1 }).eq("id", imageId);
  if (e1 || e2) return { ok: false, message: "Not saved. Please try again." };
  refresh(img.product_id, img.products?.slug);
  return { ok: true, message: "Main photo updated." };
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
  const marker = `/object/public/${PHOTO_BUCKET}/`;
  const at = img.storage_path.indexOf(marker);
  if (at >= 0) await ctx.supabase.storage.from(PHOTO_BUCKET).remove([decodeURIComponent(img.storage_path.slice(at + marker.length))]);
  if (img.is_primary) {
    const { data: next } = await ctx.supabase.from("product_images").select("id").eq("product_id", img.product_id).order("sort_order").limit(1).maybeSingle();
    if (next) await ctx.supabase.from("product_images").update({ is_primary: true }).eq("id", next.id);
  }
  refresh(img.product_id, img.products?.slug);
  return { ok: true, message: "Photo removed." };
}

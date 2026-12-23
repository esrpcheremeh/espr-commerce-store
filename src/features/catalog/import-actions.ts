"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminContext } from "@/server/auth/viewer";
import { checkImportUrl } from "./import/network";
import { extractProduct, type ImportedProduct } from "./import/extract";
import { ImportFetchError, robotsPermit, safeFetch } from "./server/safe-fetch";
import { PHOTO_BUCKET, PHOTO_MAX_BYTES, photoPath } from "./photo-upload";
import { FIXTURE_IMPORT, FIXTURE_LIBRARY } from "./import/fixture";

/**
 * Product import for the editor (admins only). Reading a link never writes anything; pictures are
 * copied into our storage only with the admin's confirmation that the store may use them, and the
 * source and confirmation are recorded with each picture.
 */
export type ImportResult =
  | { ok: true; kind: "page" | "image"; sourceUrl: string; host: string; siteName?: string; product?: ImportedProduct; images: string[]; message: string }
  | { ok: false; message: string; manual: boolean };

export type LibraryPhoto = { id: string; src: string; product: string };
export type ImportPhotosResult = { ok: boolean; message: string; photos: { id: string; src: string; alt: string }[]; failed: string[] };

const Id = z.uuid();
const SUPPORTED: Record<string, string> = { "image/jpeg": "image/jpeg", "image/png": "image/png", "image/webp": "image/webp" };

async function admin() {
  const ctx = await getAdminContext();
  return ctx;
}

/** Reads a product page or a direct image link. */
export async function importFromLink(raw: unknown): Promise<ImportResult> {
  if (typeof raw !== "string") return { ok: false, message: "Paste a web address.", manual: true };
  const url = checkImportUrl(raw);
  if (!url) return { ok: false, message: "Paste a full web address starting with https://", manual: true };
  const ctx = await admin();
  if (ctx.mode === "preview") {
    // Preview has no network access: one fixed example page shows how importing works.
    if (url.hostname === "import.example") return FIXTURE_IMPORT(url.href);
    return { ok: false, message: "Sign in with an admin account to import from other sites.", manual: true };
  }
  if (ctx.mode !== "live") return { ok: false, message: "Sign in with an admin account to do this.", manual: true };

  // robots.txt governs reading pages. A site that refuses is still asked for this one link as an
  // image only (the admin pasted it); anything other than a picture is discarded unread.
  const pagesAllowed = await robotsPermit(url.href);
  let res;
  try {
    res = await safeFetch(url.href, { accept: pagesAllowed ? "text/html,application/xhtml+xml,image/jpeg,image/png,image/webp;q=0.9,*/*;q=0.5" : "image/jpeg,image/png,image/webp", maxBytes: PHOTO_MAX_BYTES });
  } catch (e) {
    const why = e instanceof ImportFetchError ? e.message : "The site could not be reached.";
    return { ok: false, manual: true, message: `${why} Enter the details yourself, or paste a direct image link.` };
  }
  const host = new URL(res.url).hostname.replace(/^www\./, "");
  const type = res.contentType.split(";")[0]!.trim();
  if (type.startsWith("image/")) {
    if (!SUPPORTED[type] || !sniff(res.body)) return { ok: false, manual: true, message: "That image type is not supported. Use a JPEG, PNG or WebP image." };
    return { ok: true, kind: "image", sourceUrl: res.url, host, images: [res.url], message: `Image found on ${host}.` };
  }
  if (!pagesAllowed) return { ok: false, manual: true, message: `${url.hostname} does not allow automatic reading. Enter the details yourself, or paste a direct image link.` };
  if (!type.includes("html")) return { ok: false, manual: true, message: "That link is not a product page or an image." };
  const product = extractProduct(res.body.toString("utf8"), res.url);
  if (!product.name && !product.images.length) {
    return { ok: false, manual: true, message: `No product details were found on ${host}. Enter them yourself, or paste a direct image link.` };
  }
  return { ok: true, kind: "page", sourceUrl: res.url, host, siteName: product.siteName, product, images: product.images, message: `Product details imported from ${product.siteName ?? host}.` };
}

/** Copies chosen pictures into our storage and adds them to the product, recording where each came from. */
export async function importProductPhotos(productId: unknown, urls: unknown, rightsConfirmed: unknown): Promise<ImportPhotosResult> {
  const ctx = await admin();
  if (ctx.mode !== "live") return { ok: false, message: "Sign in with an admin account to do this.", photos: [], failed: [] };
  if (!Id.safeParse(productId).success) return { ok: false, message: "Unknown product.", photos: [], failed: [] };
  const list = z.array(z.string().max(2048)).min(1).max(12).safeParse(urls);
  if (!list.success) return { ok: false, message: "Choose up to 12 pictures.", photos: [], failed: [] };
  if (rightsConfirmed !== true) return { ok: false, message: "Confirm that the store may use these pictures.", photos: [], failed: [] };
  const id = productId as string;
  const { data: product } = await ctx.supabase.from("products").select("name,slug,product_images(sort_order,is_primary)").eq("id", id).maybeSingle();
  if (!product) return { ok: false, message: "Unknown product.", photos: [], failed: [] };

  let order = (product.product_images ?? []).reduce((m, p) => Math.max(m, p.sort_order + 1), 0);
  let hasPrimary = (product.product_images ?? []).some((p) => p.is_primary);
  const photos: ImportPhotosResult["photos"] = [];
  const failed: string[] = [];
  for (const src of list.data) {
    const url = checkImportUrl(src);
    try {
      // Pictures the admin chose and confirmed the rights to; only a real JPEG, PNG or WebP is kept.
      if (!url) throw new Error("not allowed");
      const res = await safeFetch(url.href, { accept: "image/jpeg,image/png,image/webp", maxBytes: PHOTO_MAX_BYTES });
      const type = sniff(res.body);
      if (!type) throw new Error("not an image");
      const path = photoPath(id, type);
      const up = await ctx.supabase.storage.from(PHOTO_BUCKET).upload(path, res.body, { contentType: type, upsert: false });
      if (up.error) throw new Error("upload");
      const publicUrl = ctx.supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
      const { data: row, error } = await ctx.supabase.from("product_images").insert({
        product_id: id, storage_path: publicUrl, alt_text: product.name, sort_order: order, is_primary: !hasPrimary,
        source_url: url.href, rights_confirmed_at: new Date().toISOString(), rights_confirmed_by: ctx.viewer.userId,
      }).select("id").single();
      if (error || !row) { await ctx.supabase.storage.from(PHOTO_BUCKET).remove([path]); throw new Error("save"); }
      photos.push({ id: row.id, src: publicUrl, alt: product.name });
      order += 1;
      hasPrimary = true;
    } catch {
      failed.push(src);
    }
  }
  if (photos.length) { revalidatePath(`/admin/products/${id}/edit`); revalidatePath(`/products/${product.slug}`); }
  const message = photos.length
    ? `${photos.length} picture${photos.length > 1 ? "s" : ""} saved to your store.${failed.length ? ` ${failed.length} could not be copied.` : ""}`
    : "The pictures could not be copied. Download them and use Upload Images instead.";
  return { ok: photos.length > 0, message, photos, failed };
}

/** Pictures already in our storage, newest first, for reuse on another product. */
export async function listMediaLibrary(search: unknown): Promise<{ ok: boolean; photos: LibraryPhoto[]; message?: string }> {
  const ctx = await admin();
  const term = typeof search === "string" ? search.trim().slice(0, 60).toLowerCase() : "";
  if (ctx.mode === "preview") return { ok: true, photos: FIXTURE_LIBRARY.filter((p) => !term || p.product.toLowerCase().includes(term)) };
  if (ctx.mode !== "live") return { ok: false, photos: [], message: "Sign in with an admin account to do this." };
  const { data, error } = await ctx.supabase.from("product_images").select("id,storage_path,created_at,products(name)")
    .like("storage_path", `%/object/public/${PHOTO_BUCKET}/%`).order("created_at", { ascending: false }).limit(300);
  if (error) return { ok: false, photos: [], message: "The media library is temporarily unavailable." };
  const seen = new Set<string>();
  const photos: LibraryPhoto[] = [];
  for (const r of data ?? []) {
    if (seen.has(r.storage_path)) continue;
    seen.add(r.storage_path);
    const name = r.products?.name ?? "";
    if (term && !name.toLowerCase().includes(term)) continue;
    photos.push({ id: r.id, src: r.storage_path, product: name });
    if (photos.length >= 60) break;
  }
  return { ok: true, photos };
}

/** Adds a picture from the media library to a product (the same stored file; nothing is copied). */
export async function addLibraryPhoto(productId: unknown, imageId: unknown): Promise<ImportPhotosResult> {
  const ctx = await admin();
  if (ctx.mode !== "live") return { ok: false, message: "Sign in with an admin account to do this.", photos: [], failed: [] };
  if (!Id.safeParse(productId).success || !Id.safeParse(imageId).success) return { ok: false, message: "Unknown picture.", photos: [], failed: [] };
  const [{ data: src }, { data: product }] = await Promise.all([
    ctx.supabase.from("product_images").select("storage_path").eq("id", imageId as string).maybeSingle(),
    ctx.supabase.from("products").select("name,slug,product_images(storage_path,sort_order,is_primary)").eq("id", productId as string).maybeSingle(),
  ]);
  if (!src || !product || !src.storage_path.includes(`/object/public/${PHOTO_BUCKET}/`)) return { ok: false, message: "Unknown picture.", photos: [], failed: [] };
  const existing = product.product_images ?? [];
  if (existing.some((p) => p.storage_path === src.storage_path)) return { ok: false, message: "This product already has that picture.", photos: [], failed: [] };
  const { data: row, error } = await ctx.supabase.from("product_images").insert({
    product_id: productId as string, storage_path: src.storage_path, alt_text: product.name,
    sort_order: existing.reduce((m, p) => Math.max(m, p.sort_order + 1), 0), is_primary: !existing.some((p) => p.is_primary),
  }).select("id").single();
  if (error || !row) return { ok: false, message: "Picture not added. Please try again.", photos: [], failed: [] };
  revalidatePath(`/admin/products/${productId as string}/edit`);
  revalidatePath(`/products/${product.slug}`);
  return { ok: true, message: "Picture added.", photos: [{ id: row.id, src: src.storage_path, alt: product.name }], failed: [] };
}

/** The real file type from its first bytes (never trust the site's label). */
function sniff(b: Buffer): string | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.length > 12 && b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  return null;
}

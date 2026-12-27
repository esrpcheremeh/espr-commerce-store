"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { getAdminContext } from "@/server/auth/viewer";
import { checkImportUrl } from "./import/network";
import { extractProduct, type ImportedProduct } from "./import/extract";
import { ImportFetchError, robotsPermit, safeFetch } from "./server/safe-fetch";
import { PHOTO_BUCKET, PHOTO_MAX_BYTES, isStagedPath, stagedPath } from "./photo-upload";
import { FIXTURE_IMPORT, FIXTURE_LIBRARY } from "./import/fixture";

/**
 * Product import for the editor (admins only). Reading a link changes no product: details fill the
 * form for review. Pictures are copied into our storage at once and recorded with their source.
 */
export type ImportResult =
  | { ok: true; kind: "page" | "image"; sourceUrl: string; host: string; siteName?: string; product?: ImportedProduct; images: string[];
      /** Pictures copied into our storage (in preview: the example pictures, not stored). */
      photos: StagedPhoto[]; failed: number; message: string }
  | { ok: false; message: string; manual: boolean };

export type LibraryPhoto = { id: string; src: string; product: string };
export type ImportPhotosResult = { ok: boolean; message: string; photos: { id: string; src: string; alt: string; path?: string }[]; failed: string[] };

const Id = z.uuid();
const SUPPORTED: Record<string, string> = { "image/jpeg": "image/jpeg", "image/png": "image/png", "image/webp": "image/webp" };

async function admin() {
  const ctx = await getAdminContext();
  return ctx;
}

const MAX_LINK_PICTURES = 6;
export type StagedPhoto = { src: string; path?: string; sourceUrl?: string };

/** Copies one picture into our storage (imports/<id>.<ext>), kept only if it is a real JPEG, PNG or WebP. */
async function storeBytes(ctx: LiveCtx, body: Buffer, sourceUrl: string): Promise<StagedPhoto | null> {
  const type = sniff(body);
  if (!type) return null;
  const path = stagedPath(type);
  const up = await ctx.supabase.storage.from(PHOTO_BUCKET).upload(path, body, { contentType: type, cacheControl: "31536000", upsert: false });
  if (up.error) return null;
  return { src: ctx.supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl, path, sourceUrl };
}
async function storeLinked(ctx: LiveCtx, src: string): Promise<StagedPhoto | null> {
  const url = checkImportUrl(src);
  if (!url) return null;
  try {
    const res = await safeFetch(url.href, { accept: "image/jpeg,image/png,image/webp", maxBytes: PHOTO_MAX_BYTES });
    return await storeBytes(ctx, res.body, url.href);
  } catch { return null; }
}
type LiveCtx = Extract<Awaited<ReturnType<typeof admin>>, { mode: "live" }>;

/**
 * Reads a product page or a direct image link. Pictures are copied into our storage straight away
 * (so the product never depends on the other site), with their source recorded; the importing admin
 * is responsible for them under the administrator policy.
 */
export async function importFromLink(raw: unknown): Promise<ImportResult> {
  if (typeof raw !== "string") return { ok: false, message: "Paste a web address.", manual: true };
  const url = checkImportUrl(raw);
  if (!url) return { ok: false, message: "Paste a full web address starting with https://", manual: true };
  const ctx = await admin();
  if (ctx.mode === "preview") {
    // Preview has no network access: one fixed example page shows how importing works.
    if (url.hostname === "import.example") { const r = FIXTURE_IMPORT(url.href); return { ...r, photos: r.images.map((src) => ({ src, sourceUrl: url.href })), failed: 0 }; }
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
    return { ok: false, manual: true, message: why };
  }
  const host = new URL(res.url).hostname.replace(/^www\./, "");
  const type = res.contentType.split(";")[0]!.trim();
  if (type.startsWith("image/") || sniff(res.body)) {
    if (!SUPPORTED[type] && !sniff(res.body)) return { ok: false, manual: true, message: "Use a JPEG, PNG or WebP image." };
    const photo = await storeBytes(ctx, res.body, res.url);
    if (!photo) return { ok: false, manual: true, message: "Use a JPEG, PNG or WebP image." };
    return { ok: true, kind: "image", sourceUrl: res.url, host, images: [res.url], photos: [photo], failed: 0, message: "Image added" };
  }
  if (!pagesAllowed) return { ok: false, manual: true, message: `${host} does not allow automatic reading.` };
  if (!type.includes("html")) return { ok: false, manual: true, message: "No image or product found at this link." };
  const product = extractProduct(res.body.toString("utf8"), res.url);
  if (!product.name && !product.images.length) return { ok: false, manual: true, message: `No product details found on ${host}.` };
  const stored = await Promise.all(product.images.slice(0, MAX_LINK_PICTURES).map((src) => storeLinked(ctx, src)));
  const photos = stored.filter((p): p is StagedPhoto => !!p);
  return { ok: true, kind: "page", sourceUrl: res.url, host, siteName: product.siteName, product, images: product.images, photos, failed: stored.length - photos.length, message: `Details from ${product.siteName ?? host}` };
}

/**
 * Adds pictures already in our storage (imported or uploaded before the product existed) to a
 * product, in order, recording where imported ones came from.
 */
export async function attachStagedPhotos(productId: unknown, items: unknown): Promise<ImportPhotosResult> {
  const ctx = await admin();
  if (ctx.mode !== "live") return { ok: false, message: "Sign in with an admin account to do this.", photos: [], failed: [] };
  if (!Id.safeParse(productId).success) return { ok: false, message: "Unknown product.", photos: [], failed: [] };
  const list = z.array(z.object({ path: z.string().refine(isStagedPath), sourceUrl: z.string().max(2048).regex(/^https?:\/\/\S+$/).optional() })).min(1).max(20).safeParse(items);
  if (!list.success) return { ok: false, message: "Those pictures could not be added.", photos: [], failed: [] };
  const id = productId as string;
  const { data: product } = await ctx.supabase.from("products").select("name,slug,product_images(storage_path,sort_order,is_primary)").eq("id", id).maybeSingle();
  if (!product) return { ok: false, message: "Unknown product.", photos: [], failed: [] };
  let order = (product.product_images ?? []).reduce((m, p) => Math.max(m, p.sort_order + 1), 0);
  let hasPrimary = (product.product_images ?? []).some((p) => p.is_primary);
  const photos: ImportPhotosResult["photos"] = [];
  const failed: string[] = [];
  const now = new Date().toISOString();
  for (const item of list.data) {
    const src = ctx.supabase.storage.from(PHOTO_BUCKET).getPublicUrl(item.path).data.publicUrl;
    if ((product.product_images ?? []).some((p) => p.storage_path === src)) continue;
    const { data: row, error } = await ctx.supabase.from("product_images").insert({
      product_id: id, storage_path: src, alt_text: product.name, sort_order: order, is_primary: !hasPrimary,
      ...(item.sourceUrl ? { source_url: item.sourceUrl, rights_confirmed_at: now, rights_confirmed_by: ctx.viewer.userId } : {}),
    }).select("id").single();
    if (error || !row) { failed.push(item.path); continue; }
    photos.push({ id: row.id, src, alt: product.name, path: item.path });
    order += 1;
    hasPrimary = true;
  }
  if (photos.length) { revalidatePath(`/admin/products/${id}/edit`); revalidatePath(`/products/${product.slug}`); }
  return { ok: photos.length > 0, message: failed.length ? `${failed.length} picture${failed.length > 1 ? "s" : ""} could not be added.` : "", photos, failed };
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

/** Adds a picture from the media library to a product, as its own copy of the stored file. */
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
  // Each stored file belongs to one product (unique path), so a picture from another product is copied.
  const marker = `/object/public/${PHOTO_BUCKET}/`;
  const fromPath = src.storage_path.slice(src.storage_path.indexOf(marker) + marker.length);
  const ext = /\.(webp|jpe?g|png)$/i.exec(fromPath)?.[1]?.toLowerCase() ?? "webp";
  const toPath = `library/${crypto.randomUUID()}.${ext}`;
  const copied = await ctx.supabase.storage.from(PHOTO_BUCKET).copy(fromPath, toPath);
  if (copied.error) return { ok: false, message: "Picture not added. Please try again.", photos: [], failed: [] };
  const storagePath = ctx.supabase.storage.from(PHOTO_BUCKET).getPublicUrl(toPath).data.publicUrl;
  const { data: row, error } = await ctx.supabase.from("product_images").insert({
    product_id: productId as string, storage_path: storagePath, alt_text: product.name,
    sort_order: existing.reduce((m, p) => Math.max(m, p.sort_order + 1), 0), is_primary: !existing.some((p) => p.is_primary),
  }).select("id").single();
  if (error || !row) {
    await ctx.supabase.storage.from(PHOTO_BUCKET).remove([toPath]);
    return { ok: false, message: "Picture not added. Please try again.", photos: [], failed: [] };
  }
  revalidatePath(`/admin/products/${productId as string}/edit`);
  revalidatePath(`/products/${product.slug}`);
  return { ok: true, message: "Picture added.", photos: [{ id: row.id, src: storagePath, alt: product.name }], failed: [] };
}

export type CopyPhotosResult = { ok: boolean; copied: number; failed: string[]; remaining: number; message: string };
const COPY_BATCH = 4;
const OURS = `/object/public/${PHOTO_BUCKET}/`;

/**
 * One-time tidy-up: copies product photos that still load from another site (or from the app's
 * built-in pictures) into our storage, a few addresses per call (the page calls again until none
 * remain). A photo from another site gets a new entry with its source recorded, then the old one is
 * removed (main photo and order kept); a built-in picture just gets its new address. A photo that
 * can't be fetched is left as it was and reported.
 */
export async function copyOutsidePhotos(skip: unknown = []): Promise<CopyPhotosResult> {
  const ctx = await admin();
  if (ctx.mode !== "live") return { ok: false, copied: 0, failed: [], remaining: 0, message: "Sign in with an admin account to do this." };
  const skipped = z.array(z.string().max(2048)).max(200).catch([]).parse(skip);
  const { data: rows, error } = await ctx.supabase.from("product_images")
    .select("id,product_id,storage_path,alt_text,sort_order,is_primary,products(slug)").not("storage_path", "like", `%${OURS}%`).order("storage_path").limit(500);
  if (error) return { ok: false, copied: 0, failed: [], remaining: 0, message: "Photos couldn't be read. Please try again." };
  const all = (rows ?? []).filter((r) => !skipped.includes(r.storage_path));
  const batch = [...new Set(all.map((r) => r.storage_path))].slice(0, COPY_BATCH);
  const origin = await siteOrigin();
  const failed: string[] = [];
  let copied = 0;
  const slugs = new Set<string>();
  for (const path of batch) {
    const external = /^https?:\/\//i.test(path);
    let body: Buffer | null = null;
    try {
      if (external) body = (await safeFetch(path, { accept: "image/jpeg,image/png,image/webp", maxBytes: PHOTO_MAX_BYTES })).body;
      else if (path.startsWith("/") && !path.startsWith("//") && origin) {
        const res = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(8000) });
        if (res.ok) body = Buffer.from(await res.arrayBuffer());
      }
    } catch { body = null; }
    const stored = body && body.length <= PHOTO_MAX_BYTES ? await storeBytes(ctx, body, path) : null;
    if (!stored?.path) { failed.push(path); continue; }
    const uses = all.filter((r) => r.storage_path === path);
    for (const r of uses) {
      if ((r.products as { slug: string } | null)?.slug) slugs.add((r.products as { slug: string }).slug);
      if (!external) {
        const { error: e } = await ctx.supabase.from("product_images").update({ storage_path: stored.src }).eq("id", r.id);
        if (!e) copied++;
        continue;
      }
      const { data: fresh, error: e1 } = await ctx.supabase.from("product_images").insert({
        product_id: r.product_id, storage_path: stored.src, alt_text: r.alt_text, sort_order: r.sort_order, is_primary: false,
        source_url: path, rights_confirmed_at: new Date().toISOString(), rights_confirmed_by: ctx.viewer.userId,
      }).select("id").single();
      if (e1 || !fresh) continue;
      const { error: e2 } = await ctx.supabase.from("product_images").delete().eq("id", r.id);
      if (e2) { await ctx.supabase.from("product_images").delete().eq("id", fresh.id); continue; }
      if (r.is_primary) await ctx.supabase.from("product_images").update({ is_primary: true }).eq("id", fresh.id);
      copied++;
    }
  }
  for (const slug of slugs) revalidatePath(`/products/${slug}`);
  revalidatePath("/admin/products");
  revalidatePath("/", "layout");
  const remaining = all.filter((r) => !batch.includes(r.storage_path)).length;
  return { ok: true, copied, failed, remaining: Math.max(0, remaining), message: "" };
}

async function siteOrigin(): Promise<string | null> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host || !/^[a-z0-9.-]+(?::\d+)?$/i.test(host)) return null;
  return `${h.get("x-forwarded-proto") === "http" ? "http" : "https"}://${host}`;
}

/** The real file type from its first bytes (never trust the site's label). */
function sniff(b: Buffer): string | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.length > 12 && b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  return null;
}

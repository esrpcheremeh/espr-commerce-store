/** Product photo uploads: Supabase Storage bucket and the rules the browser and server both check. */
export const PHOTO_BUCKET = "product-photos";
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Why a file cannot be used, or null when it is fine. */
export function photoProblem(file: { type: string; size: number }): string | null {
  if (!PHOTO_TYPES[file.type]) return "Use a JPEG, PNG or WebP photo.";
  if (file.size > PHOTO_MAX_BYTES) return "Photos must be 5 MB or smaller.";
  if (file.size === 0) return "That file is empty.";
  return null;
}

/** Storage path for a new photo: <product id>/<random id>.<ext>. */
export function photoPath(productId: string, type: string, id: string = crypto.randomUUID()): string {
  return `${productId}/${id}.${PHOTO_TYPES[type] ?? "jpg"}`;
}

/** Only paths this app creates, inside the product's own folder, are accepted. */
export function isProductPhotoPath(productId: string, path: string): boolean {
  const m = /^([0-9a-f-]{36})\/[0-9a-f-]{36}\.(?:jpg|png|webp)$/i.exec(path);
  return !!m && m[1]!.toLowerCase() === productId.toLowerCase();
}

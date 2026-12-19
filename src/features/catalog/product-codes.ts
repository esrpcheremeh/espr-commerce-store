import { slugify } from "./slug";
import { editDistance, normaliseText } from "./search";

/** A product as the editor knows it for suggestions, duplicate checks and unique codes. */
export type CatalogEntry = { id: string; name: string; slug: string; brand: string | null; categoryId: string | null; status: string; skus: string[] };

/** The slug for a name, made unique against the catalogue ("tv", "tv-2", "tv-3", …). */
export function uniqueSlug(name: string, taken: ReadonlySet<string>): string {
  const base = slugify(name);
  if (!base) return "";
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) {
    const s = `${base.slice(0, 76)}-${n}`;
    if (!taken.has(s)) return s;
  }
}

/** SKU prefix: brand letters and the market code, e.g. "ESPR-US". Products without a brand use the store's short name. */
export function skuPrefix(brand: string, market: string, fallback: string): string {
  const b = (brand || fallback).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8) || "SKU";
  return `${b}-${market.toUpperCase()}`;
}

/**
 * The next product number for a prefix, following the catalogue's pattern PREFIX-NNN-VV
 * (e.g. ESPR-US-016 after ESPR-US-015-02).
 */
export function nextProductNumber(prefix: string, skus: Iterable<string>): number {
  const re = new RegExp(`^${prefix.replace(/[-.]/g, "\\$&")}-(\\d{3,})(?:-\\d+)?$`);
  let max = 0;
  for (const s of skus) {
    const m = re.exec(s.toUpperCase());
    if (m) max = Math.max(max, Number(m[1]));
  }
  return max + 1;
}

/** A SKU for option `index` (0-based) of a product, unique against `taken`: PREFIX-NNN-VV. */
export function makeSku(prefix: string, productNumber: number, index: number, taken: ReadonlySet<string>): string {
  const n = String(productNumber).padStart(3, "0");
  for (let v = index + 1; ; v++) {
    const sku = `${prefix}-${n}-${String(v).padStart(2, "0")}`;
    if (!taken.has(sku)) return sku;
  }
}

export type Duplicate = { entry: CatalogEntry; reason: "name" | "slug" | "sku" | "similar" };

/** Products that look like the one being edited: same SKU, same URL, same name or a very close name. */
export function findDuplicates(draft: { id?: string; name: string; slug: string; skus: string[] }, catalog: readonly CatalogEntry[]): Duplicate[] {
  const name = normaliseText(draft.name);
  const skus = new Set(draft.skus.map((s) => s.trim().toUpperCase()).filter(Boolean));
  const out: Duplicate[] = [];
  for (const entry of catalog) {
    if (entry.id === draft.id) continue;
    const other = normaliseText(entry.name);
    if (entry.skus.some((s) => skus.has(s.toUpperCase()))) out.push({ entry, reason: "sku" });
    else if (draft.slug && entry.slug === draft.slug) out.push({ entry, reason: "slug" });
    else if (name.length >= 3 && other === name) out.push({ entry, reason: "name" });
    else if (name.length >= 8 && editDistance(name, other, 3) <= Math.min(3, Math.floor(name.length / 8))) out.push({ entry, reason: "similar" });
  }
  return out.slice(0, 3);
}

/** An option's name from its field values ("55\"", "40\" Full HD 1080p"), or "Default" with none. */
export function optionName(attributes: Record<string, string>, fields: readonly string[]): string {
  const parts = fields.map((f) => attributes[f]?.trim()).filter(Boolean);
  return parts.length ? parts.join(" ").slice(0, 80) : "Default";
}

/**
 * A starting description built only from what the admin entered: name, brand, category and the
 * option values. Never adds specifications that are not in the editor.
 */
export function draftDescription(p: { name: string; brand: string; category: string; options: { attributes: Record<string, string> }[]; fields: readonly string[] }): string {
  const lines = [`${p.brand ? `${p.brand} ` : ""}${p.name.trim()}${p.category ? ` from our ${p.category} range` : ""}.`];
  for (const f of p.fields) {
    const values = [...new Set(p.options.map((o) => o.attributes[f]?.trim()).filter(Boolean))];
    if (values.length) lines.push(`- ${f}: ${values.join(", ")}`);
  }
  return lines.join("\n");
}

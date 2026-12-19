/**
 * Option fields shown in the product editor for each category (owner decision 2026-12-19: kept in
 * code, no database table). Keys match the variant `attributes` already used by the catalogue, so the
 * product page's options and specifications keep working. The editor also adds any key that products
 * in the same category already use, so a field added in the database is never hidden.
 * Values are never preset: suggestions come only from values already saved in the catalogue.
 */
export const CATEGORY_FIELDS: Record<string, readonly string[]> = {
  "espr-tvs": ["Screen size", "Resolution"],
  "espr-audio": ["Color"],
  "espr-tv-accessories": ["Length"],
  "espr-charging": ["Color", "Length"],
};

/** Fields for a category: configured ones first, then keys its products already use. */
export function fieldsFor(categorySlug: string | null | undefined, usedKeys: readonly string[] = []): string[] {
  const configured = CATEGORY_FIELDS[categorySlug ?? ""] ?? [];
  return [...new Set([...configured, ...usedKeys])];
}

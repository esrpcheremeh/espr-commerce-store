import type { CatalogVariant } from "./types";

/** One choice group on the product page, e.g. "Storage" with "128 GB" and "256 GB". */
export type OptionGroup = { name: string; values: string[] };

/**
 * Choice groups built from the variants in the database. When every variant carries the same
 * attribute keys (e.g. RAM and Storage), each key becomes a group; otherwise one "Option" group
 * lists the variant names. Nothing is invented: a group only offers values a real variant has.
 */
export function optionGroups(variants: CatalogVariant[]): OptionGroup[] {
  if (variants.length < 2) return [];
  const keys = Object.keys(variants[0]!.attributes).sort();
  const sameKeys = keys.length > 0 && variants.every((v) => {
    const k = Object.keys(v.attributes).sort();
    return k.length === keys.length && k.every((x, i) => x === keys[i] && v.attributes[x]);
  });
  if (!sameKeys) return [{ name: "Option", values: variants.map((v) => v.name) }];
  // Keep the order values first appear in (variants are ordered by the catalogue).
  const groups = keys.map((name) => ({ name, values: [...new Set(variants.map((v) => v.attributes[name]!))] }));
  // A key whose value never changes is not a choice.
  return groups.filter((g) => g.values.length > 1);
}

export type Selection = Record<string, string>;

/** The current choices of a variant, in the shape of `optionGroups`. */
export function selectionOf(variant: CatalogVariant, groups: OptionGroup[]): Selection {
  return Object.fromEntries(groups.map((g) => [g.name, g.name === "Option" && !(g.name in variant.attributes) ? variant.name : variant.attributes[g.name]!]));
}

function matches(v: CatalogVariant, sel: Selection, groups: OptionGroup[]): boolean {
  return groups.every((g) => {
    const want = sel[g.name];
    if (want === undefined) return true;
    return (g.name === "Option" && !(g.name in v.attributes) ? v.name : v.attributes[g.name]) === want;
  });
}

/**
 * The variant for a choice. When the exact combination does not exist, keeps the value just
 * picked and the closest other choices, preferring variants in stock.
 */
export function variantFor(variants: CatalogVariant[], groups: OptionGroup[], sel: Selection, picked?: string): CatalogVariant {
  const exact = variants.filter((v) => matches(v, sel, groups));
  const pool = exact.length ? exact : picked ? variants.filter((v) => matches(v, { [picked]: sel[picked]! }, groups)) : variants;
  const list = pool.length ? pool : variants;
  return list.find((v) => v.inStock) ?? list[0]!;
}

/** Whether a value can still be chosen alongside the other current choices (a real variant exists). */
export function valueAvailable(variants: CatalogVariant[], groups: OptionGroup[], sel: Selection, group: string, value: string): { exists: boolean; inStock: boolean } {
  const hits = variants.filter((v) => matches(v, { ...sel, [group]: value }, groups));
  return { exists: hits.length > 0, inStock: hits.some((v) => v.inStock) };
}

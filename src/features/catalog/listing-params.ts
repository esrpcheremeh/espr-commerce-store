import type { ProductQuery, ProductSort } from "./types";

/** Listing URL parameters (/products, /categories/[slug]): deep-linkable, survive refresh and back. */
export type ListingParams = {
  q?: string;
  category?: string;
  sort?: string;
  /** "in": in stock only. */
  stock?: string;
  /** "1": genuine discounts only. */
  deals?: string;
  /** Comma-separated brand names. */
  brand?: string;
  /** Whole currency units (e.g. dollars), inclusive. */
  min?: string;
  max?: string;
  /** Minimum star rating, 1–4. */
  rating?: string;
  /** "list" for the list view; grid otherwise. */
  view?: string;
  page?: string;
};

export const LISTING_SORTS: { value: ProductSort; label: string }[] = [
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
  { value: "discount", label: "Biggest discount" },
  { value: "name", label: "Name" },
];

const SORTS = new Set<string>(["relevance", ...LISTING_SORTS.map((s) => s.value)]);

function wholeUnits(v: string | undefined): bigint | undefined {
  if (!v || !/^\d{1,7}$/.test(v)) return undefined;
  return BigInt(v) * 100n;
}

/** Turns URL parameters into a catalogue query; anything malformed is ignored, never an error. */
export function listingQuery(params: ListingParams, fixedCategory?: string): ProductQuery {
  const rating = Number(params.rating);
  const brands = (params.brand ?? "").split(",").map((b) => b.trim()).filter(Boolean).slice(0, 20);
  let minPrice = wholeUnits(params.min);
  let maxPrice = wholeUnits(params.max);
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice];
  // A maximum of $50 includes $50.99: the bound is the whole unit the shopper typed.
  if (maxPrice !== undefined) maxPrice += 99n;
  return {
    q: params.q,
    category: fixedCategory ?? params.category,
    sort: params.sort && SORTS.has(params.sort) ? (params.sort as ProductSort) : undefined,
    inStockOnly: params.stock === "in",
    dealsOnly: params.deals === "1",
    brands: brands.length ? brands : undefined,
    minPrice,
    maxPrice,
    minRating: Number.isInteger(rating) && rating >= 1 && rating <= 4 ? rating : undefined,
    page: Number(params.page) || 1,
  };
}

/** Whether any filter (not search or sort) is active, for "Clear all". */
export function hasFilters(params: ListingParams): boolean {
  return Boolean(params.category || params.stock || params.deals || params.brand || params.min || params.max || params.rating);
}

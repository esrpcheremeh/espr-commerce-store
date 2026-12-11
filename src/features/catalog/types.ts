/** Where catalogue data came from. "preview-fixture" data is sample data and must be labelled. */
export type DataSource = "live" | "preview-fixture";

export type CatalogVariant = {
  id: string;
  name: string;
  sku: string;
  pricePesewas: string; // integer pesewas as a string (bigint-safe)
  compareAtPesewas: string | null;
  inStock: boolean;
  attributes: Record<string, string>;
};

export type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  brand: string | null;
  categoryName: string;
  categorySlug: string | null;
  imageUrl: string | null;
  /** All photos in display order (from `product_images`); empty or absent means only `imageUrl`. */
  images?: ProductPhoto[];
  /** Shows a "New" badge. Live data sets this only once the catalogue exposes a publish date. */
  isNew?: boolean;
  /** Star rating from visible customer reviews; absent until the first review. Never invented. */
  rating?: { average: number; count: number };
  variants: CatalogVariant[];
};

export type ProductPhoto = { src: string; alt: string };

/** Photos for the gallery: every stored photo, or the primary photo alone. */
export function productPhotos(product: Pick<CatalogProduct, "images" | "imageUrl" | "name">): ProductPhoto[] {
  if (product.images?.length) return product.images;
  return product.imageUrl ? [{ src: product.imageUrl, alt: product.name }] : [];
}

export type CatalogCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  /** Category photo for shortcut cards; null falls back to the category icon. */
  imageUrl?: string | null;
};

export type ProductSort = "relevance" | "price-asc" | "price-desc" | "name";

export type ProductQuery = {
  q?: string;
  category?: string;
  sort?: ProductSort;
  inStockOnly?: boolean;
  /** Only products with a real compare-at price above the selling price. */
  dealsOnly?: boolean;
  page?: number;
  pageSize?: number;
};

export type ProductPage = {
  items: CatalogProduct[];
  total: number;
  page: number;
  pageCount: number;
  source: DataSource;
};

export function lowestPrice(product: CatalogProduct): string {
  return product.variants.reduce(
    (min, v) => (BigInt(v.pricePesewas) < BigInt(min) ? v.pricePesewas : min),
    product.variants[0]?.pricePesewas ?? "0",
  );
}

export function isInStock(product: CatalogProduct): boolean {
  return product.variants.some((v) => v.inStock);
}

/** Price shown on cards: the lowest-priced variant, with its compare-at price when that is higher. */
export function cardPrice(product: CatalogProduct): { pricePesewas: string; comparePesewas: string | null; discountPercent: number | null } {
  const v = product.variants.reduce<CatalogVariant | undefined>((min, x) => (!min || BigInt(x.pricePesewas) < BigInt(min.pricePesewas) ? x : min), undefined);
  if (!v) return { pricePesewas: "0", comparePesewas: null, discountPercent: null };
  const price = BigInt(v.pricePesewas);
  const compare = v.compareAtPesewas === null ? null : BigInt(v.compareAtPesewas);
  if (compare === null || compare <= price) return { pricePesewas: v.pricePesewas, comparePesewas: null, discountPercent: null };
  const pct = Number(((compare - price) * 100n) / compare);
  return { pricePesewas: v.pricePesewas, comparePesewas: v.compareAtPesewas, discountPercent: pct >= 1 ? pct : null };
}

export function isDeal(product: CatalogProduct): boolean {
  return product.variants.some((v) => v.compareAtPesewas !== null && BigInt(v.compareAtPesewas) > BigInt(v.pricePesewas));
}

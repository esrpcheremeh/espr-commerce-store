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
  variants: CatalogVariant[];
};

export type CatalogCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
};

export type ProductSort = "relevance" | "price-asc" | "price-desc" | "name";

export type ProductQuery = {
  q?: string;
  category?: string;
  sort?: ProductSort;
  inStockOnly?: boolean;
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

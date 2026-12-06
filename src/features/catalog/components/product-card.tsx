import Link from "next/link";
import type { CatalogProduct } from "../types";
import { isInStock, lowestPrice } from "../types";
import { ProductImage } from "./product-image";
import { Price } from "./price";
import { StockBadge } from "./stock-badge";

export function ProductCard({ product, priority }: { product: CatalogProduct; priority?: boolean }) {
  const multiPrice = new Set(product.variants.map((v) => v.pricePesewas)).size > 1;
  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex min-w-0 flex-col rounded-lg border border-line bg-surface p-2.5 shadow-card transition-shadow hover:shadow-raised md:p-3"
    >
      <ProductImage src={product.imageUrl} alt={product.name} priority={priority} />
      <div className="mt-3 flex min-w-0 flex-1 flex-col gap-1">
        <p className="truncate text-xs text-muted">{product.categoryName}</p>
        <h3 className="line-clamp-2 text-sm font-semibold text-navy group-hover:underline md:text-[0.9375rem]">{product.name}</h3>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-2 gap-y-1 pt-2">
          <Price pesewas={lowestPrice(product)} from={multiPrice} className="text-base" />
          <StockBadge inStock={isInStock(product)} />
        </div>
      </div>
    </Link>
  );
}

export function ProductGrid({ products, priorityCount = 0 }: { products: CatalogProduct[]; priorityCount?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">
      {products.map((p, i) => (
        <li key={p.id} className="min-w-0"><ProductCard product={p} priority={i < priorityCount} /></li>
      ))}
    </ul>
  );
}

import Link from "next/link";
import type { CatalogProduct } from "../types";
import { cardPrice } from "../types";
import { ProductImage } from "./product-image";
import { formatMoney } from "@/lib/money/format";
import { cn } from "@/lib/cn";
import { AddToCartButton } from "@/features/cart/components/add-to-cart-button";
import { SaveButton } from "@/features/saved/components/save-button";
import { QuickViewButton } from "./quick-view";

/** `quickView` adds a Quick View button (product page sections), so shoppers can buy without losing their place. */
export function ProductCard({ product, priority, className, quickView }: { product: CatalogProduct; priority?: boolean; className?: string; quickView?: boolean }) {
  const { pricePesewas, comparePesewas, discountPercent } = cardPrice(product);
  const multiPrice = new Set(product.variants.map((v) => v.pricePesewas)).size > 1;
  return (
    <article className={cn("relative flex h-full min-w-0 flex-col rounded-xl border border-line bg-surface p-3 shadow-card transition-shadow hover:shadow-raised", className)}>
      <div className="relative">
        <Link href={`/products/${product.slug}`} tabIndex={-1} aria-hidden>
          <ProductImage src={product.imageUrl} alt={product.name} priority={priority} className="bg-surface" />
        </Link>
        {discountPercent ? (
          <span className="absolute top-0 left-0 rounded-md bg-danger px-2 py-0.5 text-xs font-bold text-white">-{discountPercent}%</span>
        ) : product.isNew ? (
          <span className="absolute top-0 left-0 rounded-md bg-accent px-2 py-0.5 text-xs font-bold text-white">New</span>
        ) : null}
        <SaveButton slug={product.slug} name={product.name} className="absolute -top-1 -right-1" />
        {quickView ? <QuickViewButton product={product} className="absolute top-10 -right-1" /> : null}
      </div>
      <div className="mt-2 flex min-w-0 flex-1 flex-col">
        <h3 className="line-clamp-2 min-h-10 text-sm leading-5 font-medium text-ink md:text-[0.9375rem]">
          <Link href={`/products/${product.slug}`} className="hover:text-navy hover:underline">{product.name}</Link>
        </h3>
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          {multiPrice ? <span className="text-xs font-medium text-muted">from</span> : null}
          <span className="text-base font-bold text-ink md:text-lg">{formatMoney(pricePesewas)}</span>
          {comparePesewas ? <s className="text-xs text-muted"><span className="sr-only">Was </span>{formatMoney(comparePesewas)}</s> : null}
        </p>
        <div className="mt-auto pt-3"><AddToCartButton product={product} /></div>
      </div>
    </article>
  );
}

/** Product cards in a grid. `fourUp`: exactly two per row on phones and four from tablet up (home sections). */
export function ProductGrid({ products, priorityCount = 0, wide = false, fourUp = false, label, quickView }: { products: CatalogProduct[]; priorityCount?: number; wide?: boolean; fourUp?: boolean; label?: string; quickView?: boolean }) {
  return (
    <ul aria-label={label} className={cn("grid grid-cols-2 gap-3 md:gap-4", fourUp ? "md:grid-cols-4" : "sm:grid-cols-3 lg:grid-cols-4", wide && !fourUp && "xl:grid-cols-6")}>
      {products.map((p, i) => (
        <li key={p.id} className="min-w-0"><ProductCard product={p} priority={i < priorityCount} quickView={quickView} /></li>
      ))}
    </ul>
  );
}

/** Horizontally scrolling row of cards (mobile "Deals for you"). Scrolls inside itself; the page never overflows. */
export function ProductRail({ products, label }: { products: CatalogProduct[]; label: string }) {
  return (
    <ul aria-label={label} className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
      {products.map((p) => (
        <li key={p.id} className="w-[44%] max-w-52 min-w-36 shrink-0 snap-start"><ProductCard product={p} /></li>
      ))}
    </ul>
  );
}

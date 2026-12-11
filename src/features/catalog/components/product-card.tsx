import Link from "next/link";
import type { CatalogProduct } from "../types";
import { cardPrice } from "../types";
import { CategoryIcon } from "./category-icon";
import { cn } from "@/lib/cn";
import { AddToCartButton } from "@/features/cart/components/add-to-cart-button";
import { SaveButton } from "@/features/saved/components/save-button";
import { categoryTone } from "@/features/marketing/home-art";
import { QuickViewButton } from "./quick-view";
import { isFullFrame } from "../query";
import { ProductPhotoImg } from "./product-photo-img";
import { DiscountBadge, PriceTag } from "./price";
import { CardRating } from "@/features/reviews/components/card-rating";

/**
 * The universal product card (DESIGN_SYSTEM.md "Product card"), used on the home page, category,
 * search, deals and related-product grids. The cut-out photo sits on its category's tone with a soft
 * shadow that follows its shape; the white body keeps name, price and button on the same lines across a row.
 * Shows real data only: the star rating comes from customer reviews ("No reviews yet" until the first
 * one), discounts only from a verified original (compare-at) price: one red
 * badge on the photo, the struck original beside the price, never a second badge.
 * `quickView` adds a Quick View button (product page sections).
 */
export function ProductCard({ product, priority, className, quickView }: { product: CatalogProduct; priority?: boolean; className?: string; quickView?: boolean }) {
  const { pricePesewas, comparePesewas, discountPercent } = cardPrice(product);
  const multiPrice = new Set(product.variants.map((v) => v.pricePesewas)).size > 1;
  const href = `/products/${product.slug}`;
  return (
    <article className={cn("group relative flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-white shadow-card transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-0.5 hover:shadow-raised motion-reduce:transition-none motion-reduce:hover:translate-y-0", className)}>
      <div className={cn("relative aspect-[4/3] overflow-hidden after:pointer-events-none after:absolute after:inset-0 after:shadow-[inset_0_-10px_14px_-12px_rgb(8_45_85/0.18)]", categoryTone(product.categorySlug ?? "", 0))}>
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0 block">
          {product.imageUrl ? (
            <ProductPhotoImg
              src={product.imageUrl}
              alt=""
              loading={priority ? "eager" : "lazy"}
              className={cn("size-full transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100", isFullFrame(product.imageUrl) ? "object-cover" : "object-contain p-[7%] drop-shadow-[0_10px_12px_rgb(8_45_85/0.28)]")}
            />
          ) : (
            <span className="flex size-full items-center justify-center"><CategoryIcon slug={product.categorySlug ?? ""} className="size-1/4 text-white drop-shadow-sm" /></span>
          )}
        </Link>
        {discountPercent ? (
          <DiscountBadge percent={discountPercent} className="absolute top-2.5 left-2.5" />
        ) : product.isNew ? (
          <span className="absolute top-2.5 left-2.5 rounded-md bg-accent px-2 py-0.5 text-xs font-bold text-white shadow-card">New</span>
        ) : null}
        <SaveButton slug={product.slug} name={product.name} className="absolute top-2 right-2 bg-white shadow-card md:top-2.5 md:right-2.5" />
        {quickView ? <QuickViewButton product={product} className="absolute top-14 right-2 bg-white shadow-card md:right-2.5" /> : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-3 md:gap-2 md:p-4">
        <h3 className="line-clamp-2 min-h-10 text-sm leading-5 font-bold text-navy md:min-h-11 md:text-base md:leading-[1.375rem]">
          <Link href={href} className="hover:underline">{product.name}</Link>
        </h3>
        <CardRating rating={product.rating} href={`${href}#reviews`} />
        <PriceTag pesewas={pricePesewas} compareAtPesewas={comparePesewas} from={multiPrice} className="min-h-7" />
        <div className="mt-auto pt-1"><AddToCartButton product={product} className="h-10 rounded-lg shadow-card md:h-11" /></div>
      </div>
    </article>
  );
}

/**
 * Product cards in a grid. `fourUp`: exactly two per row on phones and four from tablet up (home sections).
 * `sidebar`: beside the listing filter sidebar (two, then three, four on very wide screens).
 */
export function ProductGrid({ products, priorityCount = 0, wide = false, fourUp = false, sidebar = false, label, quickView }: { products: CatalogProduct[]; priorityCount?: number; wide?: boolean; fourUp?: boolean; sidebar?: boolean; label?: string; quickView?: boolean }) {
  return (
    <ul aria-label={label} className={cn("grid grid-cols-2 gap-3 md:gap-4", fourUp ? "md:grid-cols-4" : sidebar ? "sm:grid-cols-3 2xl:grid-cols-4" : "sm:grid-cols-3 lg:grid-cols-4", wide && !fourUp && "xl:grid-cols-6")}>
      {products.map((p, i) => (
        <li key={p.id} className="min-w-0"><ProductCard product={p} priority={i < priorityCount} quickView={quickView} /></li>
      ))}
    </ul>
  );
}

/**
 * List view of the product listing (DESIGN_SYSTEM.md "Product listing"): the same photo, badge, heart,
 * rating, price and button as the card, laid out in a row with the description. Real data only.
 */
export function ProductRow({ product, priority }: { product: CatalogProduct; priority?: boolean }) {
  const { pricePesewas, comparePesewas, discountPercent } = cardPrice(product);
  const multiPrice = new Set(product.variants.map((v) => v.pricePesewas)).size > 1;
  const href = `/products/${product.slug}`;
  return (
    <article className="group relative flex min-w-0 overflow-hidden rounded-xl border border-line bg-white shadow-card transition-shadow duration-300 hover:shadow-raised">
      <div className={cn("relative w-32 shrink-0 self-stretch overflow-hidden sm:w-52 md:w-60", categoryTone(product.categorySlug ?? "", 0))}>
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0 block">
          {product.imageUrl ? (
            <ProductPhotoImg src={product.imageUrl} alt="" loading={priority ? "eager" : "lazy"} className={cn("size-full", isFullFrame(product.imageUrl) ? "object-cover" : "object-contain p-[8%] drop-shadow-[0_10px_12px_rgb(8_45_85/0.28)]")} />
          ) : (
            <span className="flex size-full items-center justify-center"><CategoryIcon slug={product.categorySlug ?? ""} className="size-1/3 text-white drop-shadow-sm" /></span>
          )}
        </Link>
        {discountPercent ? <DiscountBadge percent={discountPercent} className="absolute top-2 left-2" /> : product.isNew ? <span className="absolute top-2 left-2 rounded-md bg-accent px-2 py-0.5 text-xs font-bold text-white shadow-card">New</span> : null}
        <SaveButton slug={product.slug} name={product.name} className="absolute right-2 bottom-2 bg-white shadow-card sm:top-2 sm:bottom-auto" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-3 sm:flex-row sm:gap-5 sm:p-4 md:p-5">
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="text-xs font-medium text-muted">{product.categoryName}</p>
          <h3 className="line-clamp-2 text-sm leading-5 font-bold text-navy md:text-base"><Link href={href} className="hover:underline">{product.name}</Link></h3>
          <CardRating rating={product.rating} href={`${href}#reviews`} />
          {product.description ? <p className="line-clamp-2 text-sm text-muted max-sm:hidden">{product.description}</p> : null}
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:w-48 sm:items-stretch sm:justify-center">
          <PriceTag pesewas={pricePesewas} compareAtPesewas={comparePesewas} from={multiPrice} />
          <AddToCartButton product={product} className="h-10 rounded-lg shadow-card md:h-11" />
        </div>
      </div>
    </article>
  );
}

/** Products as a list (listing "List" view). */
export function ProductList({ products, priorityCount = 0, label }: { products: CatalogProduct[]; priorityCount?: number; label?: string }) {
  return (
    <ul aria-label={label} className="grid gap-3 md:gap-4">
      {products.map((p, i) => <li key={p.id} className="min-w-0"><ProductRow product={p} priority={i < priorityCount} /></li>)}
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

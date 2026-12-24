import Link from "next/link";
import { cardBlurb, plainText } from "../rich-text";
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
import { DiscountBadge } from "./price";
import { LiveCardPrice, LiveCardStock } from "./live-card-price";
import { CardRating } from "@/features/reviews/components/card-rating";

/**
 * The universal product card (DESIGN_SYSTEM.md "Product card", owner 2026-12-24 compact revamp), used on
 * the home page, shop, categories, search, deals, related products and recently viewed. White card with
 * a thin border, small radius and a faint shadow; the photo sits on white at a fixed 4:3 ratio. Body rows
 * keep the same height across a row: name (two lines), short description (one line), rating, price,
 * stock, then Add to Cart. Real data only: ratings from customer reviews ("No reviews yet" until the
 * first one), discounts only from a verified original (compare-at) price, stock from the variants.
 * `quickView` adds a Quick View button (product page sections).
 */
export function ProductCard({ product, priority, className, quickView }: { product: CatalogProduct; priority?: boolean; className?: string; quickView?: boolean }) {
  const { discountPercent } = cardPrice(product);
  const href = `/products/${product.slug}`;
  // Whole sentences that fit two lines: shorter on phones, longer from 768px.
  const short = cardBlurb(product.description, 64);
  const long = cardBlurb(product.description, 110);
  return (
    <article className={cn("group relative flex h-full min-w-0 flex-col overflow-hidden rounded-md border border-line bg-surface shadow-card transition-shadow duration-200 hover:shadow-raised motion-reduce:transition-none", className)}>
      <div className="relative aspect-[4/3] overflow-hidden bg-surface">
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0 block">
          {product.imageUrl ? (
            <ProductPhotoImg
              src={product.imageUrl}
              alt=""
              loading={priority ? "eager" : "lazy"}
              className={cn("size-full transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100", isFullFrame(product.imageUrl) ? "object-cover" : "object-contain p-[5%]")}
            />
          ) : (
            <span className={cn("flex size-full items-center justify-center", categoryTone(product.categorySlug ?? "", 0))}><CategoryIcon slug={product.categorySlug ?? ""} className="size-1/4 text-white drop-shadow-sm" /></span>
          )}
        </Link>
        {discountPercent ? (
          <DiscountBadge percent={discountPercent} className="absolute top-1.5 left-1.5 shadow-none" />
        ) : product.isNew ? (
          <span className="absolute top-1.5 left-1.5 rounded-md bg-accent px-2 py-0.5 text-xs font-bold text-white">New</span>
        ) : null}
        <SaveButton slug={product.slug} name={product.name} className="absolute top-0.5 right-0.5" />
        {quickView ? <QuickViewButton product={product} className="absolute top-11 right-0.5 bg-surface/90" /> : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 border-t border-line/60 px-2 pt-1.5 pb-2 md:px-3 md:pt-2 md:pb-3 2xl:gap-2 2xl:px-4 2xl:pt-3 2xl:pb-4">
        <h3 className="line-clamp-2 min-h-10 text-sm leading-5 font-bold text-navy md:min-h-12 md:text-base md:leading-6 2xl:min-h-14 2xl:text-[1.375rem] 2xl:leading-7">
          <Link href={href} className="hover:underline">{product.name.replace(/\s+/g, " ").trim()}</Link>
        </h3>
        <p className="line-clamp-2 min-h-8 text-xs leading-4 text-ink/80 md:min-h-10 md:text-sm md:leading-5 2xl:min-h-12 2xl:text-base 2xl:leading-6">
          <span className="md:hidden">{short}</span><span className="max-md:hidden">{long}</span>
        </p>
        <CardRating rating={product.rating} href={`${href}#reviews`} />
        <LiveCardPrice product={product} tone="sale" />
        <LiveCardStock product={product} />
        <div className="mt-auto pt-1"><AddToCartButton product={product} className="h-9 rounded-md bg-navy hover:bg-navy-700 md:h-10 2xl:h-12 2xl:text-lg 2xl:[&_svg]:size-5" /></div>
      </div>
    </article>
  );
}

/**
 * Product cards in a grid. `fourUp`: exactly two per row on phones and four from tablet up (home sections).
 * `sidebar`: beside the listing filter sidebar (two, three from 640px, four from 1280px, five from 1800px).
 */
export function ProductGrid({ products, priorityCount = 0, wide = false, fourUp = false, sidebar = false, label, quickView }: { products: CatalogProduct[]; priorityCount?: number; wide?: boolean; fourUp?: boolean; sidebar?: boolean; label?: string; quickView?: boolean }) {
  return (
    <ul aria-label={label} className={cn("grid grid-cols-2 gap-1", fourUp ? "md:grid-cols-4" : sidebar ? "sm:grid-cols-3 xl:grid-cols-4 min-[1800px]:grid-cols-5" : "sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5", wide && !fourUp && "xl:grid-cols-6")}>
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
  const { discountPercent } = cardPrice(product);
  const href = `/products/${product.slug}`;
  return (
    <article className="group relative flex min-w-0 overflow-hidden rounded-md border border-line bg-surface shadow-card transition-shadow duration-200 hover:shadow-raised">
      <div className={cn("relative w-32 shrink-0 self-stretch overflow-hidden sm:w-52 md:w-60", product.imageUrl ? "bg-surface" : categoryTone(product.categorySlug ?? "", 0))}>
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0 block">
          {product.imageUrl ? (
            <ProductPhotoImg src={product.imageUrl} alt="" loading={priority ? "eager" : "lazy"} className={cn("size-full", isFullFrame(product.imageUrl) ? "object-cover" : "object-contain p-[6%]")} />
          ) : (
            <span className="flex size-full items-center justify-center"><CategoryIcon slug={product.categorySlug ?? ""} className="size-1/3 text-white drop-shadow-sm" /></span>
          )}
        </Link>
        {discountPercent ? <DiscountBadge percent={discountPercent} className="absolute top-2 left-2" /> : product.isNew ? <span className="absolute top-2 left-2 rounded-md bg-accent px-2 py-0.5 text-xs font-bold text-white shadow-card">New</span> : null}
        <SaveButton slug={product.slug} name={product.name} className="absolute right-2 bottom-2 bg-surface shadow-card sm:top-2 sm:bottom-auto" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-3 sm:flex-row sm:gap-5 sm:p-4 md:p-5">
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="text-xs font-medium text-muted">{product.categoryName}</p>
          <h3 className="line-clamp-2 text-sm leading-5 font-bold text-navy md:text-base"><Link href={href} className="hover:underline">{product.name}</Link></h3>
          <CardRating rating={product.rating} href={`${href}#reviews`} />
          {product.description ? <p className="line-clamp-2 text-sm text-muted max-sm:hidden">{plainText(product.description)}</p> : null}
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:w-48 sm:items-stretch sm:justify-center">
          <LiveCardPrice product={product} tone="sale" />
          <LiveCardStock product={product} />
          <AddToCartButton product={product} className="h-10 rounded-md bg-navy hover:bg-navy-700" />
        </div>
      </div>
    </article>
  );
}

/** Products as a list (listing "List" view). */
export function ProductList({ products, priorityCount = 0, label }: { products: CatalogProduct[]; priorityCount?: number; label?: string }) {
  return (
    <ul aria-label={label} className="grid gap-1">
      {products.map((p, i) => <li key={p.id} className="min-w-0"><ProductRow product={p} priority={i < priorityCount} /></li>)}
    </ul>
  );
}

/** Horizontally scrolling row of cards (mobile "Deals for you"). Scrolls inside itself; the page never overflows. */
export function ProductRail({ products, label }: { products: CatalogProduct[]; label: string }) {
  return (
    <ul aria-label={label} className="-mx-4 flex snap-x snap-mandatory gap-1 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
      {products.map((p) => (
        <li key={p.id} className="w-[44%] max-w-52 min-w-36 shrink-0 snap-start"><ProductCard product={p} /></li>
      ))}
    </ul>
  );
}

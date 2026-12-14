"use client";
import { useState } from "react";
import Link from "next/link";
import { Check, ShoppingCart, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/cn";
import type { CatalogProduct } from "@/features/catalog/types";
import { useCart } from "../use-cart";
import { useLiveProduct } from "@/features/catalog/live-variants";

/**
 * Card-level add to cart. One in-stock option: adds it directly. Several options: links to the
 * product page to choose. Nothing in stock: disabled. Stock is checked live (shared page check), and
 * the cart and checkout recheck prices and stock on their own.
 */
export function AddToCartButton({ product: initial, className }: { product: CatalogProduct; className?: string }) {
  const product = useLiveProduct(initial);
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const base = "inline-flex h-10 w-full items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold transition-colors";
  const inStock = product.variants.filter((v) => v.inStock);
  if (inStock.length === 0) {
    return <button type="button" disabled className={cn(base, "cursor-not-allowed bg-canvas text-muted", className)}>Out of stock</button>;
  }
  if (product.variants.length > 1) {
    return (
      <Link href={`/products/${product.slug}`} className={cn(base, "bg-accent text-white hover:bg-accent-600", className)} aria-label={`Choose options for ${product.name}`}>
        <SlidersHorizontal aria-hidden className="size-4" /> Choose Options
      </Link>
    );
  }
  const v = inStock[0]!;
  return (
    <button
      type="button"
      aria-label={`Add ${product.name} to cart`}
      onClick={() => {
        add({ variantId: v.id, productSlug: product.slug, productName: product.name, variantName: v.name, pricePesewas: v.pricePesewas }, 1);
        setAdded(true);
        setTimeout(() => setAdded(false), 1600);
      }}
      className={cn(base, "bg-accent text-white hover:bg-accent-600", className)}
    >
      {added ? <><Check aria-hidden className="size-4" /> Added</> : <><ShoppingCart aria-hidden className="size-4" /> Add to Cart</>}
    </button>
  );
}

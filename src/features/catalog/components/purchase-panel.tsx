"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatGhs } from "@/lib/money/format";
import { MAX_LINE_QUANTITY } from "@/features/cart/cart-model";
import { useCart } from "@/features/cart/use-cart";
import type { CatalogProduct } from "../types";
import { StockBadge } from "./stock-badge";
import { trackAd } from "@/features/marketing/ads";

export function PurchasePanel({ product }: { product: CatalogProduct }) {
  const { add } = useCart();
  const firstAvailable = product.variants.find((v) => v.inStock) ?? product.variants[0]!;
  const [variantId, setVariantId] = useState(firstAvailable.id);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const variant = product.variants.find((v) => v.id === variantId) ?? firstAvailable;
  useEffect(() => {
    trackAd({ name: "view_item", item: { id: product.slug, name: product.name, pricePesewas: firstAvailable.pricePesewas } });
  }, [product.slug, product.name, firstAvailable.pricePesewas]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-2xl font-bold text-ink md:text-3xl">{formatGhs(variant.pricePesewas)}</p>
        <StockBadge inStock={variant.inStock} />
      </div>

      {product.variants.length > 1 ? (
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-navy">Option</legend>
          <div className="flex flex-wrap gap-2">
            {product.variants.map((v) => (
              <label key={v.id} className="cursor-pointer">
                <input type="radio" name="variant" value={v.id} checked={v.id === variantId} onChange={() => { setVariantId(v.id); setAdded(false); }} className="peer sr-only" />
                <span className="inline-flex min-h-11 items-center rounded-md border border-line px-4 text-sm font-medium text-navy peer-checked:border-navy peer-checked:bg-navy-50 peer-checked:ring-1 peer-checked:ring-navy peer-focus-visible:outline-3 peer-focus-visible:outline-orange">
                  {v.name}{!v.inStock ? <span className="ml-1.5 text-xs text-muted">(out of stock)</span> : null}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center rounded-md border border-line" role="group" aria-label="Quantity">
          <button type="button" className="inline-flex size-11 items-center justify-center text-navy disabled:opacity-40" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity"><Minus className="size-4" /></button>
          <output className="w-10 text-center text-base font-semibold" aria-live="polite">{qty}</output>
          <button type="button" className="inline-flex size-11 items-center justify-center text-navy disabled:opacity-40" onClick={() => setQty((q) => Math.min(MAX_LINE_QUANTITY, q + 1))} disabled={qty >= MAX_LINE_QUANTITY} aria-label="Increase quantity"><Plus className="size-4" /></button>
        </div>
        <Button
          size="lg"
          className="flex-1 sm:flex-none"
          disabled={!variant.inStock}
          onClick={() => {
            add({ variantId: variant.id, productSlug: product.slug, productName: product.name, variantName: variant.name, pricePesewas: variant.pricePesewas }, qty);
            trackAd({ name: "add_to_cart", item: { id: product.slug, name: product.name, pricePesewas: variant.pricePesewas, quantity: qty } });
            setAdded(true);
          }}
        >
          {added ? <Check aria-hidden /> : <ShoppingBag aria-hidden />}
          {variant.inStock ? (added ? "Added to cart" : "Add to cart") : "Out of stock"}
        </Button>
      </div>
      <p className="sr-only" aria-live="polite">{added ? `${qty} × ${product.name} added to cart` : ""}</p>
      {added ? (
        <p className="text-sm">
          <Link href="/cart" className="font-semibold text-navy underline">View cart</Link>
          <span className="text-muted"> or keep shopping.</span>
        </p>
      ) : null}
      <p className="text-xs text-muted">SKU {variant.sku}</p>
    </div>
  );
}

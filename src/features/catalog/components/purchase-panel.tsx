"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Minus, Plus, ShoppingBag, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money/format";
import { MAX_LINE_QUANTITY } from "@/features/cart/cart-model";
import { useCart } from "@/features/cart/use-cart";
import { trackAd } from "@/features/marketing/ads";
import type { CatalogProduct } from "../types";
import { optionGroups, selectionOf, valueAvailable, variantFor, type Selection } from "../options";
import { StockBadge } from "./stock-badge";
import { DeliveryEstimate } from "./delivery-estimate";
import { MARKET } from "@/config/market";

/**
 * Price, stock, delivery, options and the buy actions. Options come from the variants in the
 * database; price and stock follow the chosen variant. `compact` is used in Quick View.
 */
export function PurchasePanel({ product, compact = false }: { product: CatalogProduct; compact?: boolean }) {
  const router = useRouter();
  const { add } = useCart();
  const groups = useMemo(() => optionGroups(product.variants), [product.variants]);
  const firstAvailable = product.variants.find((v) => v.inStock) ?? product.variants[0]!;
  const [variantId, setVariantId] = useState(firstAvailable.id);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const variant = product.variants.find((v) => v.id === variantId) ?? firstAvailable;
  const selection = selectionOf(variant, groups);
  const compare = variant.compareAtPesewas !== null && BigInt(variant.compareAtPesewas) > BigInt(variant.pricePesewas) ? variant.compareAtPesewas : null;

  useEffect(() => {
    trackAd({ name: "view_item", item: { id: product.slug, name: product.name, pricePesewas: firstAvailable.pricePesewas } });
  }, [product.slug, product.name, firstAvailable.pricePesewas]);

  function choose(group: string, value: string) {
    const next: Selection = { ...selection, [group]: value };
    setVariantId(variantFor(product.variants, groups, next, group).id);
    setAdded(false);
  }

  function addToCart() {
    add({ variantId: variant.id, productSlug: product.slug, productName: product.name, variantName: variant.name, pricePesewas: variant.pricePesewas }, qty);
    trackAd({ name: "add_to_cart", item: { id: product.slug, name: product.name, pricePesewas: variant.pricePesewas, quantity: qty } });
  }

  return (
    <div className={cn("space-y-4", !compact && "md:space-y-5")}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="text-2xl font-bold text-ink md:text-3xl">{formatMoney(variant.pricePesewas)}</p>
        {compare ? <s className="text-base text-muted"><span className="sr-only">Was </span>{formatMoney(compare)}</s> : null}
        <StockBadge inStock={variant.inStock} />
      </div>

      {!compact && MARKET.address === "gh-place" ? <DeliveryEstimate /> : null}

      {groups.map((g) => (
        <fieldset key={g.name}>
          <legend className="mb-2 text-sm font-medium text-navy">
            {g.name}: <span className="font-normal text-ink">{selection[g.name]}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {g.values.map((value) => {
              const { exists, inStock } = valueAvailable(product.variants, groups, selection, g.name, value);
              return (
                <label key={value} className="cursor-pointer">
                  <input type="radio" name={`${product.id}-${g.name}`} value={value} checked={selection[g.name] === value} onChange={() => choose(g.name, value)} className="peer sr-only" />
                  <span className={cn(
                    "inline-flex min-h-11 items-center rounded-md border border-line bg-surface px-4 text-sm font-medium text-navy peer-checked:border-navy peer-checked:bg-navy-50 peer-checked:ring-1 peer-checked:ring-navy peer-focus-visible:outline-3 peer-focus-visible:outline-accent",
                    (!exists || !inStock) && "text-muted",
                    !exists && "border-dashed",
                  )}>
                    {value}{exists && !inStock ? <span className="ml-1.5 text-xs text-muted">(out of stock)</span> : null}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium text-navy" id={`${product.id}-qty`}>Quantity</span>
        <div className="inline-flex items-center rounded-md border border-line bg-surface" role="group" aria-labelledby={`${product.id}-qty`}>
          <button type="button" className="inline-flex size-11 items-center justify-center text-navy disabled:opacity-40" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity"><Minus className="size-4" /></button>
          <output className="w-10 text-center text-base font-semibold" aria-live="polite">{qty}</output>
          <button type="button" className="inline-flex size-11 items-center justify-center text-navy disabled:opacity-40" onClick={() => setQty((q) => Math.min(MAX_LINE_QUANTITY, q + 1))} disabled={qty >= MAX_LINE_QUANTITY} aria-label="Increase quantity"><Plus className="size-4" /></button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Button size="lg" variant="outline" className="border-navy px-3" disabled={!variant.inStock} onClick={() => { addToCart(); setAdded(true); }}>
          {added ? <Check aria-hidden /> : <ShoppingBag aria-hidden />}
          {variant.inStock ? (added ? "Added to cart" : "Add to cart") : "Out of stock"}
        </Button>
        <Button size="lg" className="px-3" disabled={!variant.inStock} onClick={() => { addToCart(); router.push("/checkout"); }}>
          <Zap aria-hidden />Buy now
        </Button>
      </div>
      <p className="sr-only" aria-live="polite">{added ? `${qty} × ${product.name} added to cart` : ""}</p>
      {added ? (
        <p className="text-sm">
          <Link href="/cart" className="font-semibold text-navy underline">View cart</Link>
          <span className="text-muted"> or keep shopping.</span>
        </p>
      ) : null}
      {!compact ? <p className="text-xs text-muted">SKU {variant.sku}</p> : null}
    </div>
  );
}

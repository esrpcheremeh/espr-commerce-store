"use client";
import type { CatalogProduct } from "../types";
import { cardPrice } from "../types";
import { useLiveProduct } from "../live-variants";
import { PriceTag } from "./price";
import { IconStock } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

/** Card price that follows live prices (shared page check; server price until the first answer). */
export function LiveCardPrice({ product: initial, className, tone }: { product: CatalogProduct; className?: string; tone?: "sale" }) {
  const product = useLiveProduct(initial);
  const { pricePesewas, comparePesewas } = cardPrice(product);
  const multiPrice = new Set(product.variants.map((v) => v.pricePesewas)).size > 1;
  return <PriceTag pesewas={pricePesewas} compareAtPesewas={comparePesewas} from={multiPrice} tone={tone} className={className} />;
}

/** Card stock line from the variants' live stock: "In stock" or "Out of stock". Never a made-up count. */
export function LiveCardStock({ product: initial, className }: { product: CatalogProduct; className?: string }) {
  const product = useLiveProduct(initial);
  const inStock = product.variants.some((v) => v.inStock);
  return (
    <p className={cn("inline-flex min-h-5 items-center gap-1 text-xs font-semibold md:text-sm 2xl:text-base", inStock ? "text-success" : "text-muted", className)} data-testid="card-stock">
      {inStock ? <IconStock aria-hidden className="size-4 shrink-0 2xl:size-5" strokeWidth={2} /> : null}
      {inStock ? "In stock" : "Out of stock"}
    </p>
  );
}

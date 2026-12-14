"use client";
import type { CatalogProduct } from "../types";
import { cardPrice } from "../types";
import { useLiveProduct } from "../live-variants";
import { PriceTag } from "./price";

/** Card price that follows live prices (shared page check; server price until the first answer). */
export function LiveCardPrice({ product: initial, className }: { product: CatalogProduct; className?: string }) {
  const product = useLiveProduct(initial);
  const { pricePesewas, comparePesewas } = cardPrice(product);
  const multiPrice = new Set(product.variants.map((v) => v.pricePesewas)).size > 1;
  return <PriceTag pesewas={pricePesewas} compareAtPesewas={comparePesewas} from={multiPrice} className={className} />;
}

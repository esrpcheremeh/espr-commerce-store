"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import type { CatalogProduct } from "../types";
import { discountOf } from "../pricing";
import { DiscountBadge } from "./price";

type Selected = readonly [string, (id: string) => void];
const SelectedVariant = createContext<Selected | null>(null);

/**
 * Shares the chosen variant on the product page, so the photo's discount badge follows the
 * variant picked in the purchase panel (variant-specific pricing).
 */
export function SelectedVariantProvider({ initialId, children }: { initialId: string; children: ReactNode }) {
  const [id, setId] = useState(initialId);
  return <SelectedVariant.Provider value={[id, setId]}>{children}</SelectedVariant.Provider>;
}

/** The shared selection on the product page; a local one elsewhere (Quick View). */
export function useSelectedVariant(initialId: string): Selected {
  const shared = useContext(SelectedVariant);
  const local = useState(initialId);
  return shared ?? local;
}

/** The photo's red badge for the chosen variant; nothing when that variant has no genuine discount. */
export function SelectedDiscountBadge({ product, initialId }: { product: CatalogProduct; initialId: string }) {
  const [id] = useSelectedVariant(initialId);
  const v = product.variants.find((x) => x.id === id);
  const discount = v ? discountOf(v.pricePesewas, v.compareAtPesewas) : null;
  return discount ? <DiscountBadge percent={discount.percent} /> : null;
}

"use client";
import { useState } from "react";
import Link from "next/link";
import { Eye } from "lucide-react";
import { cn } from "@/lib/cn";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import type { CatalogProduct } from "../types";
import { ProductImage } from "./product-image";
import { PurchasePanel } from "./purchase-panel";

/**
 * Quick View: choose options and add to cart in a side panel without leaving the page, so the
 * customer keeps their place. "See full details" opens the product page.
 */
export function QuickViewButton({ product, className }: { product: CatalogProduct; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label={`Quick view: ${product.name}`}
        className={cn("inline-flex size-10 items-center justify-center rounded-full bg-surface/90 text-navy hover:bg-navy-50", className)}
      >
        <Eye aria-hidden className="size-5" strokeWidth={1.8} />
      </SheetTrigger>
      {open ? (
        <SheetContent side="right" title="Quick view" description={product.name}>
          <div className="space-y-4 p-4">
            <ProductImage src={product.imageUrl} alt={product.name} categorySlug={product.categorySlug} className="rounded-lg border border-line" />
            <div>
              {product.brand ? <p className="text-sm text-muted">{product.brand}</p> : null}
              <h2 className="text-lg font-bold">{product.name}</h2>
            </div>
            <PurchasePanel product={product} compact />
            <Link href={`/products/${product.slug}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-navy underline underline-offset-4" onClick={() => setOpen(false)}>
              See full details
            </Link>
          </div>
        </SheetContent>
      ) : null}
    </Sheet>
  );
}

"use client";
import { useEffect, useState } from "react";
import type { CatalogProduct } from "../types";
import { useRecentlyViewed } from "../use-recently-viewed";
import { ProductCard } from "./product-card";

/**
 * Remembers this product and lists the others this browser viewed. Prices and stock come fresh
 * from the catalogue; only the product slugs are stored on the device.
 */
export function RecentlyViewed({ current }: { current: string }) {
  const { slugs, remember } = useRecentlyViewed();
  const [items, setItems] = useState<CatalogProduct[]>([]);
  const others = slugs.filter((s) => s !== current).slice(0, 4);
  const key = others.join(",");

  useEffect(() => { remember(current); }, [current, remember]);

  useEffect(() => {
    if (!key) return;
    const ctrl = new AbortController();
    fetch(`/api/catalog/products?slugs=${encodeURIComponent(key)}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d: { items?: CatalogProduct[] }) => setItems(d.items ?? []))
      .catch(() => { /* offline or aborted: section stays hidden */ });
    return () => ctrl.abort();
  }, [key]);

  const shown = key ? items.filter((p) => others.includes(p.slug)) : [];
  if (!shown.length) return null;
  return (
    <section className="mt-10" aria-labelledby="recent-heading">
      <h2 id="recent-heading" className="mb-4 text-lg font-bold md:text-xl">Recently viewed</h2>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {shown.map((p) => <li key={p.id} className="min-w-0"><ProductCard product={p} quickView /></li>)}
      </ul>
    </section>
  );
}

"use client";
import { useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { QuickCell, countKey } from "@/components/shared/quick-cell";
import { IconNext } from "@/components/ui/icons";
import { quickSetStock } from "@/features/catalog/admin-actions";
import type { InventoryRow } from "../server/inventory";

const low = (r: { stock: number; threshold: number; active: boolean }) => r.active && r.stock <= r.threshold;

/** Stock by option, lowest cover first. A counted figure is recorded in place as an inventory movement. */
export function InventoryList({ rows }: { rows: InventoryRow[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-line-soft bg-surface shadow-card">
      <div aria-hidden className="hidden grid-cols-[minmax(0,1fr)_8rem_10rem_2.5rem] gap-x-3 border-b border-line-soft bg-canvas-admin px-4 py-2.5 text-xs font-semibold tracking-wide text-muted uppercase md:grid">
        <span>Product</span><span>Status</span><span className="text-right">On hand</span><span />
      </div>
      <ul aria-label="Stock levels" className="divide-y divide-line-soft">
        {rows.map((r) => <Row key={r.variantId} r={r} />)}
      </ul>
    </div>
  );
}

function Row({ r }: { r: InventoryRow }) {
  const [stock, setStock] = useState(r.stock);
  const now = { ...r, stock };
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-2.5 md:grid-cols-[minmax(0,1fr)_8rem_10rem_2.5rem]">
      <div className="min-w-0">
        <p className="truncate font-semibold text-navy">{r.productName}</p>
        <p className="truncate text-xs text-muted">{[r.variantName !== "Default" ? r.variantName : null, r.sku, `alert at ${r.threshold}`].filter(Boolean).join(" · ")}</p>
      </div>
      <Link href={`/admin/products/${r.productId}/edit`} aria-label={`Edit ${r.productName}`} className="flex size-10 items-center justify-center rounded-md text-muted hover:bg-canvas hover:text-navy md:order-last"><IconNext aria-hidden className="size-4" /></Link>
      <div className="col-span-2 flex items-center justify-between gap-3 md:col-span-1 md:contents">
        <span>{!r.active ? <Badge tone="neutral">Not on sale</Badge> : stock === 0 ? <Badge tone="danger">Out of stock</Badge> : low(now) ? <Badge tone="warning">Low</Badge> : <Badge tone="success">OK</Badge>}</span>
        <div className="md:text-right">
          <QuickCell
            label={`Stock of ${r.productName}${r.variantName !== "Default" ? `, ${r.variantName}` : ""}`} display={`${stock}`} initial={String(stock)} inputMode="numeric"
            clean={(t) => t.replace(/\D/g, "").slice(0, 5)} tone={stock === 0 ? "text-danger font-semibold" : "font-semibold"}
            save={(text) => quickSetStock(r.variantId, Number(text || 0), stock, countKey())} onSaved={(x) => x.stock !== undefined && setStock(x.stock)}
          />
        </div>
      </div>
    </li>
  );
}

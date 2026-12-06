"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Loader2, Lock, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { formatGhs, lineTotal } from "@/lib/money/format";
import { MAX_LINE_QUANTITY, reconcile, type ServerVariant } from "../cart-model";
import { useCart, useHydrated } from "../use-cart";

type Check = { key: string; state: "ok" | "error"; variants: ServerVariant[]; sample: boolean };

export function CartView() {
  const hydrated = useHydrated();
  const { state, setQuantity, remove } = useCart();
  const [result, setResult] = useState<Check | null>(null);
  const idsKey = state.lines.map((l) => l.variantId).sort().join(",");
  // A result is only valid for the exact set of variants it was fetched for.
  const check = useMemo(
    () => (result && result.key === idsKey ? result : { key: idsKey, state: idsKey ? ("loading" as const) : ("ok" as const), variants: [] as ServerVariant[], sample: false }),
    [result, idsKey],
  );

  // Revalidate prices and stock with the server whenever the set of variants changes.
  useEffect(() => {
    if (!hydrated || !idsKey) return;
    const ctrl = new AbortController();
    fetch("/api/catalog/variants", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: idsKey.split(",") }), signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { variants: ServerVariant[]; source: string }) => setResult({ key: idsKey, state: "ok", variants: d.variants, sample: d.source === "preview-fixture" }))
      .catch((e: Error) => e.name !== "AbortError" && setResult({ key: idsKey, state: "error", variants: [], sample: false }));
    return () => ctrl.abort();
  }, [hydrated, idsKey]);

  const lines = useMemo(() => (check.state === "ok" ? reconcile(state, check.variants) : state.lines.map((l) => ({ ...l, status: "ok" as const }))), [state, check]);
  const payable = lines.filter((l) => l.status === "ok" || l.status === "price-changed");
  const subtotal = payable.reduce((sum, l) => sum + lineTotal(l.pricePesewas, l.quantity), 0n);
  const changed = lines.some((l) => l.status !== "ok");

  if (!hydrated) {
    return <div aria-busy className="space-y-3"><Skeleton className="h-24 w-full" /><Skeleton className="h-24 w-full" /></div>;
  }
  if (state.lines.length === 0) {
    return (
      <EmptyState icon={ShoppingBag} title="Your cart is empty" action={<Button asChild><Link href="/products">Start shopping</Link></Button>}>
        Add products to your cart and they will be saved on this device.
      </EmptyState>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
      <section aria-labelledby="cart-items">
        <h2 id="cart-items" className="sr-only">Items</h2>
        {check.state === "error" ? (
          <Notice tone="warning" role="alert" title="We couldn't check current prices" className="mb-4">Prices and stock are shown as saved. Check your connection; we will recheck before you pay.</Notice>
        ) : null}
        {check.state === "ok" && changed ? (
          <Notice tone="warning" role="status" title="Some items changed since you added them" className="mb-4">Prices are updated to today&apos;s price. Unavailable items are not included in the total.</Notice>
        ) : null}
        <ul className="divide-y divide-line rounded-lg border border-line">
          {lines.map((l) => (
            <li key={l.variantId} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <Link href={`/products/${l.productSlug}`} className="font-semibold text-navy hover:underline">{l.productName}</Link>
                <p className="text-sm text-muted">{l.variantName} · {formatGhs(l.pricePesewas)} each</p>
                {l.status === "price-changed" && l.previousPricePesewas ? <p className="text-xs font-medium text-warning">Price changed from {formatGhs(l.previousPricePesewas)}</p> : null}
                {l.status === "out-of-stock" ? <p className="text-xs font-medium text-danger">Out of stock: not included in the total</p> : null}
                {l.status === "unavailable" ? <p className="text-xs font-medium text-danger">No longer available: please remove</p> : null}
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="inline-flex items-center rounded-md border border-line" role="group" aria-label={`Quantity for ${l.productName}`}>
                  <button type="button" className="inline-flex size-11 items-center justify-center text-navy" onClick={() => setQuantity(l.variantId, l.quantity - 1)} aria-label="Decrease quantity"><Minus className="size-4" /></button>
                  <output className="w-9 text-center font-semibold" aria-live="polite">{l.quantity}</output>
                  <button type="button" className="inline-flex size-11 items-center justify-center text-navy disabled:opacity-40" onClick={() => setQuantity(l.variantId, l.quantity + 1)} disabled={l.quantity >= MAX_LINE_QUANTITY} aria-label="Increase quantity"><Plus className="size-4" /></button>
                </div>
                <p className="w-28 text-right font-bold">{formatGhs(lineTotal(l.pricePesewas, l.quantity))}</p>
                <Button variant="ghost" size="icon" onClick={() => remove(l.variantId)} aria-label={`Remove ${l.productName}`}><Trash2 /></Button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <aside aria-labelledby="summary" className="rounded-lg border border-line bg-canvas p-5 lg:sticky lg:top-24">
        <h2 id="summary" className="text-lg font-bold">Order summary</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-semibold">{check.state === "loading" ? <Loader2 aria-label="Checking prices" className="size-4 animate-spin" /> : formatGhs(subtotal)}</dd></div>
          <div className="flex justify-between text-muted"><dt>Delivery</dt><dd>Calculated at checkout</dd></div>
        </dl>
        <Button size="lg" className="mt-5 w-full" disabled aria-describedby="checkout-note"><Lock aria-hidden /> Checkout</Button>
        <p id="checkout-note" className="mt-2 text-xs text-muted">
          {check.sample ? "These are sample products and cannot be ordered. " : ""}
          Online checkout opens once secure payments are switched on. Your cart is saved on this device.
        </p>
      </aside>
    </div>
  );
}

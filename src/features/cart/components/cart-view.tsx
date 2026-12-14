"use client";
import Link from "next/link";
import { ChevronRight, LoaderCircle, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { CHECKOUT_STEPS, StepProgress } from "@/components/shared/steps";
import { MARKET } from "@/config/market";
import { US_SHIPPING } from "@/config/us-policies";
import { formatMoney, lineTotal } from "@/lib/money/format";
import { MAX_LINE_QUANTITY } from "../cart-model";
import { useCartCheck } from "../use-cart-check";
import { WasPrice } from "@/features/catalog/components/price";

export function CartView() {
  const { hydrated, setQuantity, remove, state, check, lines, payable, subtotal, savings, changed } = useCartCheck();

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
    <>
    {US ? <StepProgress steps={CHECKOUT_STEPS} current={1} className="mb-4 rounded-xl border border-line bg-surface px-2 py-3 shadow-card md:mb-6 md:px-4" /> : null}
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
      <section aria-labelledby="cart-items">
        <h2 id="cart-items" className="sr-only">Items</h2>
        {check === "error" ? (
          <Notice tone="warning" role="alert" title="We couldn't check current prices" className="mb-4">Prices and stock are shown as saved. Check your connection; we will recheck before you pay.</Notice>
        ) : null}
        {check === "ok" && changed ? (
          <Notice tone="warning" role="status" title="Some items changed since you added them" className="mb-4">Prices are updated to today&apos;s price. Unavailable items are not included in the total.</Notice>
        ) : null}
        <ul className="divide-y divide-line rounded-lg border border-line">
          {lines.map((l) => (
            <li key={l.variantId} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <Link href={`/products/${l.productSlug}`} className="font-semibold text-navy hover:underline">{l.productName}</Link>
                <p className="text-sm text-muted">
                  {l.variantName} · <span className="font-semibold text-navy">{formatMoney(l.pricePesewas)}</span> each
                  {" "}<WasPrice pesewas={l.pricePesewas} compareAtPesewas={l.compareAtPesewas} className="text-xs" />
                </p>
                {l.status === "price-changed" && l.previousPricePesewas ? <p className="text-xs font-medium text-warning">Price changed from {formatMoney(l.previousPricePesewas)}</p> : null}
                {l.status === "out-of-stock" ? <p className="text-xs font-medium text-danger">Out of stock: not included in the total</p> : null}
                {l.status === "unavailable" ? <p className="text-xs font-medium text-danger">No longer available: please remove</p> : null}
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="inline-flex items-center rounded-md border border-line" role="group" aria-label={`Quantity for ${l.productName}`}>
                  <button type="button" className="inline-flex size-11 items-center justify-center text-navy" onClick={() => setQuantity(l.variantId, l.quantity - 1)} aria-label="Decrease quantity"><Minus className="size-4" /></button>
                  <output className="w-9 text-center font-semibold" aria-live="polite">{l.quantity}</output>
                  <button type="button" className="inline-flex size-11 items-center justify-center text-navy disabled:opacity-40" onClick={() => setQuantity(l.variantId, l.quantity + 1)} disabled={l.quantity >= MAX_LINE_QUANTITY} aria-label="Increase quantity"><Plus className="size-4" /></button>
                </div>
                <p className="w-28 text-right font-bold">{formatMoney(lineTotal(l.pricePesewas, l.quantity))}</p>
                <Button variant="ghost" size="icon" onClick={() => remove(l.variantId)} aria-label={`Remove ${l.productName}`}><Trash2 /></Button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <aside aria-labelledby="summary" className="rounded-lg border border-line bg-canvas p-5 lg:sticky lg:top-24">
        <h2 id="summary" className="text-lg font-bold">Order summary</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-semibold">{check === "loading" ? <LoaderCircle aria-label="Checking prices" className="size-4 animate-spin" /> : formatMoney(subtotal)}</dd></div>
          {savings > 0n ? <div className="flex justify-between font-semibold text-danger"><dt>You save</dt><dd>{formatMoney(savings)}</dd></div> : null}
          <div className="flex justify-between"><dt>{US ? "Shipping and tax" : "Delivery"}</dt><dd className="text-muted">{US ? "Calculated at checkout" : "Added at checkout"}</dd></div>
        </dl>
        <p className="mt-2 text-xs text-muted">{US ? `Free standard shipping on small items over ${formatMoney(BigInt(US_SHIPPING.freeOverCents))}.` : "At checkout you choose where to deliver. The delivery fee depends on the distance, like a ride fare."}</p>
        {payable.length && check !== "loading" ? (
          <Button asChild size="lg" className="mt-5 w-full"><Link href="/checkout">{US ? "Continue to delivery" : "Checkout"} <ChevronRight aria-hidden /></Link></Button>
        ) : (
          <Button size="lg" className="mt-5 w-full" disabled>Checkout</Button>
        )}
      </aside>
    </div>
    </>
  );
}

const US = MARKET.address === "us-postal";

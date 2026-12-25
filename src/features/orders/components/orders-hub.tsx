"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, CircleCheck, MapPin, Package, Search } from "lucide-react";
import { IconExpand, IconLoading, IconMail } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { carrierFor } from "../carrier";
import { cn } from "@/lib/cn";
import { formatMoney, lineTotal } from "@/lib/money/format";
import { formatStoreDate } from "@/lib/time/format";
import { useCart, useHydrated } from "@/features/cart/use-cart";
import { clearCheckoutStorage } from "@/features/checkout/checkout-storage";
import { US_CANCELLATION, US_RETURNS } from "@/config/us-policies";
import { formatLocation } from "@/features/delivery/location";
import { dbProgress, orderKey, orderProgress, PAYMENT_LABEL, type LocalOrder } from "../local-orders";
import { PAYMENT_STATE_LABEL } from "../receipt";
import { useOrderReceipt, type ReceiptEmailState } from "../receipt-delivery";
import { ShareReceiptLink } from "./receipt-tools";
import { CarrierLogo, OrderTracking } from "./order-tracking";
import { SITE, whatsappUrl } from "@/config/site";
import { formatPhone } from "@/lib/phone";
import { LOCALE, TIME_ZONE } from "@/config/locale";
import { MARKET } from "@/config/market";
import { useNow } from "../use-local-orders";
import { useOrders } from "../use-orders";
import { OrderStatusBadge } from "./order-status-badge";

const day = (d: Date) => d.toLocaleDateString(LOCALE, { weekday: "short", month: "short", day: "numeric", timeZone: TIME_ZONE });

/** The shopper's orders: list, find by number, and one order's progress and receipt. */
export function OrdersHub() {
  const hydrated = useHydrated();
  const params = useSearchParams();
  const number = params.get("order");
  if (!hydrated) return <div aria-busy className="mx-auto max-w-3xl space-y-3"><Skeleton className="h-28 w-full" /><Skeleton className="h-28 w-full" /></div>;
  return number ? <OrderDetail number={number} isNew={params.get("new") === "1"} /> : <div className="mx-auto max-w-3xl"><PageHeader title="My orders" /><OrderList /></div>;
}

export function OrderList({ empty }: { empty?: React.ReactNode }) {
  const { orders, ready } = useOrders();
  const now = useNow(15000);
  const router = useRouter();
  const [q, setQ] = useState("");
  const [notFound, setNotFound] = useState(false);

  function find(e: React.FormEvent) {
    e.preventDefault();
    const n = q.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    const hit = orders.find((o) => o.number === n);
    if (hit) router.push(`/track?order=${orderKey(hit)}`);
    else setNotFound(true);
  }

  if (!ready) return <div aria-busy className="space-y-3"><Skeleton className="h-20 w-full" /><Skeleton className="h-20 w-full" /></div>;
  if (!orders.length) {
    return empty ?? (
      <EmptyState icon={Package} title="No orders yet" action={<Button asChild><Link href="/products">Start shopping</Link></Button>}>
        When you place an order, you can follow every step of it here.
      </EmptyState>
    );
  }
  return (
    <div className="space-y-5">
      <form onSubmit={find} className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Label htmlFor="find-order">Find an order</Label>
          <Input id="find-order" value={q} onChange={(e) => { setQ(e.target.value); setNotFound(false); }} placeholder="Order number, e.g. ES2612061234" />
        </div>
        <Button type="submit" variant="secondary" aria-label="Find order"><Search aria-hidden /></Button>
      </form>
      {notFound ? <p role="status" className="text-sm text-danger">We can&apos;t find that order. Check the number on your receipt.</p> : null}
      <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
        {orders.map((o) => {
          const p = now ? progressOf(o, now) : null;
          const items = o.lines.reduce((n, l) => n + l.quantity, 0);
          return (
            <li key={orderKey(o)}>
              <Link href={`/track?order=${orderKey(o)}`} className="flex items-center gap-3 p-4 hover:bg-canvas">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-navy">Order #{o.number}</p>
                  <p className="truncate text-sm text-muted">{formatStoreDate(o.createdAt)} · {items} item{items === 1 ? "" : "s"} · {o.location.place}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {p ? <OrderStatusBadge status={p.status} /> : null}
                  <span className="text-sm font-bold">{formatMoney(o.totalPesewas)}</span>
                </div>
                <ChevronRight aria-hidden className="size-4 shrink-0 text-muted" />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function OrderDetail({ number, isNew }: { number: string; isNew: boolean }) {
  const { orders, ready, cancel, mode, reload } = useOrders();
  const now = useNow(5000);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const order = orders.find((o) => orderKey(o) === number || o.number === number);
  useConfirmCardPayment(order, reload);
  // Only right after checkout (a reopened confirmation link must not empty a new cart).
  useFinishCheckout(isNew && !!order && !!now && now.getTime() - Date.parse(order.createdAt) < 3_600_000);
  const receipt = useOrderReceipt(order, isNew);
  if (!ready) return <Skeleton className="h-96 w-full" />;
  if (!order) {
    return (
      <EmptyState icon={Package} title="We can't find this order" action={<Button asChild variant="outline"><Link href="/track">All orders</Link></Button>}>
        {mode === "online" ? "Orders can be followed on the phone or computer they were placed on, or in your account when you're signed in." : "Orders can be followed on the phone or computer they were placed on."}
      </EmptyState>
    );
  }
  async function onCancel(o: LocalOrder) {
    if (!window.confirm("Cancel this order?")) return;
    setCancelError(null);
    setCancelling(true);
    try { await cancel(o); } catch (e) { setCancelError(e instanceof Error ? e.message : "We couldn't cancel this order. Try again."); }
    setCancelling(false);
  }
  if (!now) return <Skeleton className="h-96 w-full" />;
  const p = progressOf(order, now);
  const first = order.name.split(" ")[0];
  const key = orderKey(order);
  const receiptHref = `/track/receipt?order=${key}`;
  const delivered = p.status === "delivered";
  const itemCount = order.lines.reduce((n, l) => n + l.quantity, 0);

  const carrier = carrierFor(order.db?.trackingNumber, order.db?.carrier);
  const paymentLine = `${PAYMENT_LABEL[order.payment.method]} · ${PAYMENT_STATE_LABEL[p.payment]}`;

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <div className="flex items-center justify-between gap-3">
        <Link href="/track" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-navy hover:underline"><ChevronLeft aria-hidden className="size-4" /> All orders</Link>
        <h1 className="text-sm font-semibold text-muted">Order tracking</h1>
      </div>
      {p.status === "pending" && p.payment === "awaiting" ? (
        <Notice tone="info" role="status" title="Confirming your payment…">
          We&apos;re waiting for the card payment to be confirmed. This page updates by itself; if you closed the payment window, you can cancel this order below.
        </Notice>
      ) : isNew && p.status !== "cancelled" ? (
        <section aria-labelledby="confirmed" className="rounded-xl border border-success/30 bg-surface p-4 shadow-card md:p-5" data-testid="order-confirmation">
          <div className="flex items-start gap-3">
            <CircleCheck aria-hidden className="size-8 shrink-0 fill-success text-white" />
            <div className="min-w-0">
              <h2 id="confirmed" className="text-lg font-bold md:text-xl">Thank you, {first}! Your order is confirmed.</h2>
              <p className="text-sm text-muted">Order {order.number} · {formatMoney(order.totalPesewas)} {p.payment === "paid" ? "paid" : PAYMENT_STATE_LABEL[p.payment].toLowerCase()}</p>
              {MARKET.id === "us" ? <p className="mt-1 text-sm">Arrives <strong>{day(p.eta[0])} – {day(p.eta[1])}</strong></p> : null}
              <ReceiptEmailLine state={receipt.email} />
            </div>
          </div>
          {receipt.url ? <ShareReceiptLink url={receipt.url} number={order.number} className="mt-3 sm:max-w-xs" /> : null}
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <Button asChild><Link href={receipt.url ?? receiptHref}>View receipt <ChevronRight aria-hidden /></Link></Button>
            <Button asChild variant="outline"><a href="#tracking">Track order</a></Button>
            <Button asChild variant="outline"><Link href="/products">Continue shopping</Link></Button>
          </div>
        </section>
      ) : null}

      <OrderTracking order={order} progress={p} />

      <section aria-labelledby="help-h" className="rounded-xl border border-line bg-surface p-4 text-sm shadow-card" data-testid="order-actions">
        <h2 id="help-h" className="font-bold">{delivered ? "How was your order?" : "Need help with this order?"}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {carrier && !delivered && p.status !== "cancelled" ? <Button asChild><a href={carrier.trackUrl} target="_blank" rel="noopener noreferrer"><span className="flex h-6 items-center rounded-sm bg-white px-1"><CarrierLogo carrier={carrier} small /></span>Track or manage delivery with {carrier.name}</a></Button> : null}
          {p.canCancel ? <Button variant="outline" disabled={cancelling} onClick={() => void onCancel(order)}>Cancel order</Button> : null}
          {delivered && order.lines[0]?.productSlug ? <Button asChild variant="outline"><Link href={`/products/${order.lines[0].productSlug}#reviews`}>Write a review</Link></Button> : null}
          {delivered && order.lines[0]?.productSlug ? <Button asChild variant="outline"><Link href={`/products/${order.lines[0].productSlug}`}>Buy again</Link></Button> : null}
          {delivered ? <Button asChild variant="outline"><Link href="/returns">Return an item</Link></Button> : null}
          <Button asChild variant="outline"><a href={whatsappUrl(`Hello ${SITE.shortName}, I need help with order ${order.number}.`)} target="_blank" rel="noopener noreferrer">Contact support</a></Button>
        </div>
        {cancelError ? <p role="alert" className="mt-2 text-sm text-danger">{cancelError}</p> : null}
        <p className="mt-2 text-xs text-muted">{MARKET.id === "us" ? `${US_CANCELLATION.text} Returns within ${US_RETURNS.days} days.` : "You can cancel until the order is out for delivery."}</p>
      </section>

      <details className="group rounded-xl border border-line bg-surface text-sm shadow-card" data-testid="order-details">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 [&::-webkit-details-marker]:hidden">
          <span><span className="font-bold">Order details</span> <span className="text-muted">· {itemCount} item{itemCount === 1 ? "" : "s"} · {formatMoney(order.totalPesewas)}</span></span>
          <IconExpand aria-hidden className="size-4 shrink-0 text-navy transition-transform group-open:rotate-180" />
        </summary>
        <div className="grid gap-4 border-t border-line p-4 md:grid-cols-2">
          <div>
            <h3 className="font-semibold">Products</h3>
            <ul className="mt-1 divide-y divide-line">
              {order.lines.map((l) => (
                <li key={l.variantId} className="flex justify-between gap-3 py-2">
                  <span className="min-w-0"><span className="block truncate font-medium text-ink">{l.productName}</span><span className="text-xs text-muted">{l.variantName} · Qty {l.quantity}</span>{delivered && l.productSlug ? <Link href={`/products/${l.productSlug}#reviews`} className="mt-0.5 block text-xs font-semibold text-navy underline-offset-2 hover:underline" aria-label={`Write a review of ${l.productName}`}>Write a review</Link> : null}</span>
                  <span className="shrink-0">{formatMoney(lineTotal(l.pricePesewas, l.quantity))}</span>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t border-line pt-2">
              <span className="font-bold">{p.payment === "paid" ? "Total paid" : "Total"} {formatMoney(order.totalPesewas)}</span>
              <Link href={receiptHref} className="inline-flex min-h-11 items-center gap-1 font-semibold text-navy hover:underline" data-testid="view-receipt">View receipt <ChevronRight aria-hidden className="size-4" /></Link>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold">Payment</h3>
              <p className="mt-1">{paymentLine}</p>
            </div>
            <div>
              <h3 className="mb-1 flex items-center gap-1.5 font-semibold"><MapPin aria-hidden className="size-4 text-navy" /> Delivery address</h3>
              <address className="not-italic">
                <span className="block font-semibold text-navy">{order.name}</span>
                <span className="block">{order.location.details}</span>
                <span className="block">{formatLocation(order.location)}</span>
                {order.location.digitalAddress ? <span className="block">GhanaPost GPS: {order.location.digitalAddress}</span> : null}
                <span className="block">{formatPhone(order.phone)}</span>
              </address>
            </div>
          </div>
        </div>
      </details>
    </div>
  );
}

/** What happened to the receipt email: only what is known (constitution section 14). */
function ReceiptEmailLine({ state }: { state: ReceiptEmailState }) {
  if (state === "none") return null;
  const text = { sending: "Sending your receipt…", sent: "Receipt emailed to you.", failed: "We couldn't email your receipt. You can view or print it here.", unavailable: "Your receipt is ready to view or print.", "no-email": "Your receipt is ready to view or print." }[state];
  return <p role="status" className={cn("mt-1 flex items-center gap-1.5 text-sm", state === "sent" ? "text-success" : state === "failed" ? "text-warning" : "text-muted")} data-testid="receipt-email">{state === "sending" ? <IconLoading aria-hidden className="size-4 animate-spin" /> : state === "sent" ? <IconMail aria-hidden className="size-4" /> : null}{text}</p>;
}

/** After placing an order (also when a card payment redirected back here): the cart and the checkout's saved details are done with. */
function useFinishCheckout(active: boolean) {
  const { state, clear } = useCart();
  const lines = state.lines;
  const cleared = useRef(false);
  useEffect(() => {
    if (!active || cleared.current) return;
    cleared.current = true;
    clearCheckoutStorage();
    if (lines.length) clear();
  }, [active, lines.length, clear]);
}

export function progressOf(o: LocalOrder, now: Date) {
  return o.db ? dbProgress({ ...o, db: o.db }) : orderProgress(o, now);
}

/**
 * A card order still waiting for payment: ask the store's server to check the payment with Stripe
 * (it confirms the order if Stripe says it was paid), then refresh. Stops after about two minutes.
 */
function useConfirmCardPayment(order: LocalOrder | undefined, reload: () => Promise<void>) {
  const waiting = order?.db?.provider === "stripe" && order.db.status === "pending" && order.db.paymentStatus !== "cancelled" ? order.id : undefined;
  const tries = useRef(0);
  useEffect(() => {
    if (!waiting) return;
    let stop = false;
    const tick = async () => {
      if (stop || tries.current >= 40) return;
      tries.current += 1;
      const res = await fetch("/api/checkout/stripe/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: waiting }) }).catch(() => null);
      const body = res?.ok ? ((await res.json()) as { status?: string }) : null;
      if (body?.status && body.status !== "pending" && body.status !== "requires_payment_method" && body.status !== "requires_action" && body.status !== "processing") await reload();
    };
    void tick();
    const t = setInterval(() => void tick(), 3000);
    return () => { stop = true; clearInterval(t); };
  }, [waiting, reload]);
}


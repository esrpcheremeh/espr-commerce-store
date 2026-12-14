"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, ChevronRight, Circle, MapPin, Package, Printer, Search, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/cn";
import { formatMoney, lineTotal } from "@/lib/money/format";
import { formatAccraDate } from "@/lib/time/format";
import { useHydrated } from "@/features/cart/use-cart";
import { formatLocation } from "@/features/delivery/location";
import { CUSTOMER_STATUS_LABEL } from "../status";
import { dbProgress, orderKey, orderProgress, PAYMENT_LABEL, type DbOrderState, type LocalOrder } from "../local-orders";
import { SITE } from "@/config/site";
import { formatPhone } from "@/lib/phone";
import { LOCALE, TIME_ZONE } from "@/config/locale";
import { MARKET } from "@/config/market";
import { useNow } from "../use-local-orders";
import { useOrders } from "../use-orders";
import { OrderStatusBadge } from "./order-status-badge";

const time = (d: Date) => d.toLocaleTimeString(LOCALE, { hour: "numeric", minute: "2-digit", timeZone: TIME_ZONE });
const day = (d: Date) => d.toLocaleDateString(LOCALE, { weekday: "short", day: "numeric", month: "short", timeZone: TIME_ZONE });

/** The shopper's orders: list, find by number, and one order's progress and receipt. */
export function OrdersHub() {
  const hydrated = useHydrated();
  const params = useSearchParams();
  const number = params.get("order");
  if (!hydrated) return <div aria-busy className="mx-auto max-w-3xl space-y-3"><Skeleton className="h-28 w-full" /><Skeleton className="h-28 w-full" /></div>;
  return number ? <OrderDetail number={number} isNew={params.get("new") === "1"} /> : <div className="mx-auto max-w-3xl"><OrderList /></div>;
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
                  <p className="truncate text-sm text-muted">{formatAccraDate(o.createdAt)} · {items} item{items === 1 ? "" : "s"} · {o.location.place}</p>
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
  const { orders, ready, cancel, mode, reload } = useOrders(10000);
  const now = useNow(5000);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const order = orders.find((o) => orderKey(o) === number || o.number === number);
  useConfirmCardPayment(order, reload);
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

  return (
    <div className="space-y-4">
      <Link href="/track" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-navy hover:underline print:hidden"><ArrowLeft aria-hidden className="size-4" /> All orders</Link>
      {p.status === "pending" && p.payment === "awaiting" ? (
        <Notice tone="info" role="status" title="Confirming your payment…">
          We&apos;re waiting for the card payment to be confirmed. This page updates by itself; if you closed the payment window, you can cancel this order below.
        </Notice>
      ) : isNew && p.status !== "cancelled" ? (
        <Notice tone="success" role="status" title={`Thank you, ${first}! Your order is confirmed.`}>
          Order #{order.number}. {order.payment.method === "cod" ? `Pay ${formatMoney(order.totalPesewas)} when it arrives.` : `${formatMoney(order.totalPesewas)} paid by ${PAYMENT_LABEL[order.payment.method]}${testNote(order.db)}.`} Your receipt is below. Follow each step of the delivery here.
        </Notice>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <section aria-labelledby="progress" className="rounded-xl border border-line bg-surface p-4 shadow-card md:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm text-muted">Order #{order.number}</p>
              <h2 id="progress" className="text-xl font-bold md:text-2xl">{CUSTOMER_STATUS_LABEL[p.status]}</h2>
              {p.status === "cancelled" ? (
                <p className="text-sm text-muted">{p.payment === "refunded" ? `Refund of ${formatMoney(order.totalPesewas)} issued to your ${PAYMENT_LABEL[order.payment.method]}.` : "Nothing was charged."}</p>
              ) : p.status === "delivered" ? (
                <p className="text-sm text-muted">Delivered to {order.location.place}. Enjoy!</p>
              ) : p.status === "pending" ? (
                <p className="text-sm text-muted">Shipping starts as soon as your payment is confirmed.</p>
              ) : (
                <p className="text-sm text-muted">Arrives {day(p.eta[0])} – {day(p.eta[1])}</p>
              )}
              {order.db?.trackingNumber ? <p className="mt-1 text-sm">Tracking number <strong className="font-mono text-navy" data-testid="tracking-number">{order.db.trackingNumber}</strong></p> : null}
            </div>
          </div>

          <ol className="mt-5 space-y-0" aria-label="Order progress">
            {p.steps.map((s, i) => {
              const last = i === p.steps.length - 1;
              const cancelledHere = p.status === "cancelled" && !s.done && (i === 0 || p.steps[i - 1]!.done);
              return (
                <li key={s.key} className="relative flex gap-3 pb-5 last:pb-0">
                  {!last ? <span aria-hidden className={cn("absolute top-6 bottom-0 left-[0.6875rem] w-0.5", s.done && p.steps[i + 1]!.done ? "bg-success" : "bg-line")} /> : null}
                  {cancelledHere ? <XCircle aria-hidden className="relative size-6 shrink-0 text-danger" /> : s.done ? <CheckCircle2 aria-hidden className="relative size-6 shrink-0 fill-success text-white" /> : <Circle aria-hidden className="relative size-6 shrink-0 text-line" />}
                  <div className="min-w-0">
                    <p className={cn("text-sm font-semibold", s.done ? "text-ink" : "text-muted")}>{cancelledHere ? "Cancelled" : s.label}<span className="sr-only">{s.done ? " (done)" : " (pending)"}</span></p>
                    {s.at ? <p className="text-xs text-muted">{day(s.at)}, {time(s.at)}</p> : null}
                    {s.detail ? <p className="text-xs text-ink">{s.detail}</p> : null}
                  </div>
                </li>
              );
            })}
          </ol>

          {p.canCancel ? (
            <Button variant="outline" className="mt-5 print:hidden" disabled={cancelling} onClick={() => void onCancel(order)}>Cancel order</Button>
          ) : null}
          {cancelError ? <p role="alert" className="mt-2 text-sm text-danger">{cancelError}</p> : null}
        </section>

        <div className="space-y-4">
          <section aria-labelledby="delivery-h" className="rounded-xl border border-line bg-surface p-4 text-sm shadow-card">
            <h2 id="delivery-h" className="mb-2 flex items-center gap-2 font-bold"><MapPin aria-hidden className="size-4 text-navy" /> Delivery</h2>
            <address className="not-italic">
              <span className="block font-semibold text-navy">{order.name}</span>
              <span className="block">{order.location.details}</span>
              <span className="block">{formatLocation(order.location)}</span>
              {order.location.digitalAddress ? <span className="block">GhanaPost GPS: {order.location.digitalAddress}</span> : null}
              <span className="block">{formatPhone(order.phone)}</span>
            </address>
          </section>
          <Receipt order={order} paymentState={p.payment} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2 print:hidden">
        <Button asChild><Link href="/products">Continue shopping</Link></Button>
      </div>
    </div>
  );
}

function progressOf(o: LocalOrder, now: Date) {
  return o.db ? dbProgress({ ...o, db: o.db }) : orderProgress(o, now);
}

function testNote(db: DbOrderState | undefined): string {
  if (MARKET.id !== "us") return "";
  return db?.provider === "stripe" ? "" : " (test mode: no money was taken)";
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

function Receipt({ order, paymentState }: { order: LocalOrder; paymentState: ReturnType<typeof orderProgress>["payment"] }) {
  const paid = { paid: "Paid", due: "Due on delivery", awaiting: "Awaiting payment", refunded: "Refunded", "not-charged": "Not charged" }[paymentState];
  const stripe = order.db?.provider === "stripe";
  const receiptNo = paymentState === "paid" || paymentState === "refunded" ? `R-${order.number}` : null;
  return (
    <section aria-labelledby="receipt-h" className="rounded-xl border border-line bg-surface p-4 text-sm shadow-card">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <h2 id="receipt-h" className="font-bold">Receipt</h2>
          <p className="text-xs text-muted">{SITE.legalName}{receiptNo ? <> · <span data-testid="receipt-number">No. {receiptNo}</span></> : null}</p>
        </div>
        <button type="button" onClick={() => window.print()} className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-navy hover:underline print:hidden"><Printer aria-hidden className="size-4" /> Print</button>
      </div>
      <ul className="divide-y divide-line">
        {order.lines.map((l) => (
          <li key={l.variantId} className="flex justify-between gap-3 py-2">
            <span className="min-w-0">{l.productSlug ? <Link href={`/products/${l.productSlug}`} className="block truncate font-medium text-ink hover:underline">{l.productName}</Link> : <span className="block truncate font-medium text-ink">{l.productName}</span>}<span className="text-muted">{l.variantName} × {l.quantity}</span></span>
            <span className="shrink-0">{formatMoney(lineTotal(l.pricePesewas, l.quantity))}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-2 space-y-1.5 border-t border-line pt-2">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatMoney(order.subtotalPesewas)}</dd></div>
        <div className="flex justify-between"><dt>{MARKET.id === "us" ? "Shipping" : "Delivery"}</dt><dd>{formatMoney(order.deliveryPesewas)}</dd></div>
        {order.taxPesewas ? <div className="flex justify-between"><dt>Sales tax</dt><dd>{formatMoney(order.taxPesewas)}</dd></div> : null}
        <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{formatMoney(order.totalPesewas)}</dd></div>
        <div className="flex justify-between border-t border-line pt-1.5"><dt>Payment</dt><dd className="text-right">{PAYMENT_LABEL[order.payment.method]}{stripe ? " via Stripe" : ""}{order.payment.network ? ` · ${order.payment.network}` : ""}{MARKET.id === "us" && order.db?.provider !== "stripe" ? " (test mode)" : ""}</dd></div>
        <div className="flex justify-between"><dt>Status</dt><dd className="font-semibold">{paid}</dd></div>
        {order.payment.reference ? <div className="flex justify-between text-xs text-muted"><dt>Reference</dt><dd>{order.payment.reference}</dd></div> : null}
        <div className="flex justify-between text-xs text-muted"><dt>Placed</dt><dd>{formatAccraDate(order.createdAt, true)}</dd></div>
      </dl>
    </section>
  );
}

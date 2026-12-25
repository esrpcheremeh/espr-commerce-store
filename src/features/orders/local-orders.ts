import { lineTotal } from "@/lib/money/format";
import { parseLocation, quoteFor, type DeliveryLocation } from "@/features/delivery/location";
import type { CartLine } from "@/features/cart/cart-model";
import type { OrderStatus } from "./status";
import { MARKET } from "@/config/market";
import { usDeliveryWindow } from "@/config/us-policies";

/**
 * Order to cash with simulated payments (pure model).
 *
 * Payments are not switched on yet. Orders move through the same states a real order will:
 * placed → paid → being prepared → out for delivery → delivered, on a fast clock so the whole
 * journey can be followed in a few minutes. No money moves. When the site is connected to the
 * database the order is stored there (see db-orders.ts, public.place_order, which advances on the
 * same schedule); otherwise it is kept on this device.
 */
export type PaymentMethod = "momo" | "card" | "cod";
export type MomoNetwork = "MTN" | "Telecel" | "AirtelTigo";

export type LocalOrder = {
  /** Database id when the order is stored online; device-only orders have none. */
  id?: string;
  number: string;
  createdAt: string;
  name: string;
  phone: string; // +233XXXXXXXXX
  location: DeliveryLocation;
  lines: CartLine[];
  subtotalPesewas: string;
  deliveryPesewas: string;
  /** Sales tax (US orders to New York); absent when none. */
  taxPesewas?: string;
  /** California e-waste fee (TVs shipped to California); absent when none. */
  recyclingFeePesewas?: string;
  /** US: largest TV in the order in inches (0 or absent when none), for the delivery estimate. */
  tvInches?: number;
  totalPesewas: string;
  payment: { method: PaymentMethod; network?: MomoNetwork; account?: string; reference: string };
  cancelledAt?: string;
  /** Orders stored online: status, timeline and payment as recorded in the database. */
  db?: DbOrderState;
};

export type DbOrderState = {
  status: OrderStatus;
  trackingNumber?: string;
  /** Shipping company chosen when it shipped: ups, usps, fedex or dhl. */
  carrier?: string;
  /** Customer-visible timeline, oldest first. */
  events: { status: string; description: string; at: string }[];
  provider: string;
  paymentStatus: string;
  refunded: boolean;
};

/** Minutes after placing when each step completes (fast clock for the simulation). */
export const STEP_MINUTES = { processing: 1, shipped: 3, delivered: 6 } as const;

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  momo: "Mobile Money",
  card: "Card",
  cod: "Pay on delivery",
};

export { formatGhanaPhone, normaliseGhanaPhone } from "@/lib/phone";

/** Mobile Money network from the number's prefix. */
export function momoNetwork(e164: string): MomoNetwork | null {
  const p = e164.replace(/^\+233/, "0").slice(0, 3);
  if (["024", "025", "053", "054", "055", "059"].includes(p)) return "MTN";
  if (["020", "050"].includes(p)) return "Telecel";
  if (["026", "027", "056", "057"].includes(p)) return "AirtelTigo";
  return null;
}

/** Subtotal, delivery (by distance to the location) and total. */
export function orderTotals(lines: Pick<CartLine, "pricePesewas" | "quantity">[], location: DeliveryLocation) {
  const subtotal = lines.reduce((s, l) => s + lineTotal(l.pricePesewas, l.quantity), 0n);
  const delivery = lines.length ? BigInt(quoteFor(location).feePesewas) : 0n;
  return { subtotal, delivery, total: subtotal + delivery };
}

function randomDigits(n: number): string {
  const a = new Uint32Array(1);
  globalThis.crypto.getRandomValues(a);
  return String(a[0]! % 10 ** n).padStart(n, "0");
}

export function createOrder(input: {
  name: string; phone: string; location: DeliveryLocation; lines: CartLine[];
  payment: { method: PaymentMethod; network?: MomoNetwork; account?: string };
}, now = new Date()): LocalOrder {
  const { subtotal, delivery, total } = orderTotals(input.lines, input.location);
  const ymd = now.toISOString().slice(2, 10).replace(/-/g, "");
  return {
    number: `ES${ymd}${randomDigits(4)}`,
    createdAt: now.toISOString(),
    name: input.name.trim(),
    phone: input.phone,
    location: input.location,
    lines: input.lines,
    subtotalPesewas: String(subtotal),
    deliveryPesewas: String(delivery),
    totalPesewas: String(total),
    payment: { ...input.payment, reference: `${input.payment.method.toUpperCase()}-${randomDigits(8)}` },
  };
}

export type Step = { key: string; label: string; at: Date | null; done: boolean; detail?: string };

export type Progress = {
  status: OrderStatus;
  steps: Step[];
  payment: "paid" | "due" | "awaiting" | "refunded" | "not-charged";
  canCancel: boolean;
  /** Expected delivery window (dates) for display. */
  eta: [Date, Date];
};

const addMinutes = (d: Date, m: number) => new Date(d.getTime() + m * 60_000);
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);

/** Expected delivery window from `start`: US business days by item type (us-policies.ts), Ghana by distance. */
function deliveryWindow(order: LocalOrder, start: Date): [Date, Date] {
  if (MARKET.id === "us") return usDeliveryWindow(start, order.tvInches ?? 0);
  const { days } = quoteFor(order.location);
  return [addDays(start, days[0]), addDays(start, days[1])];
}

export function orderProgress(order: LocalOrder, now = new Date()): Progress {
  const t0 = new Date(order.createdAt);
  const prepaid = order.payment.method !== "cod";
  const eta = deliveryWindow(order, t0);
  const cancelled = order.cancelledAt ? new Date(order.cancelledAt) : null;
  const end = cancelled && cancelled < now ? cancelled : now;
  const at = {
    placed: t0,
    paid: prepaid ? t0 : addMinutes(t0, STEP_MINUTES.delivered),
    processing: addMinutes(t0, STEP_MINUTES.processing),
    shipped: addMinutes(t0, STEP_MINUTES.shipped),
    delivered: addMinutes(t0, STEP_MINUTES.delivered),
  };
  const done = (d: Date) => d <= end;
  const raw: Step[] = [
    { key: "placed", label: "Order placed", at: at.placed, done: true },
    ...(prepaid ? [{ key: "paid" as const, label: `Paid by ${PAYMENT_LABEL[order.payment.method]}`, at: at.paid, done: true }] : []),
    { key: "processing", label: "Being prepared", at: at.processing, done: done(at.processing) },
    { key: "shipped", label: "Out for delivery", at: at.shipped, done: done(at.shipped) },
    { key: "delivered", label: prepaid ? "Delivered" : "Delivered and paid", at: at.delivered, done: done(at.delivered) },
  ];
  const steps = raw.map((s) => ({ ...s, at: s.done ? s.at : null }));

  let status: OrderStatus = "confirmed";
  if (done(at.processing)) status = "processing";
  if (done(at.shipped)) status = "shipped";
  if (done(at.delivered)) status = "delivered";
  if (cancelled && cancelled <= now) status = "cancelled";

  const payment: Progress["payment"] =
    status === "cancelled" ? (prepaid ? "refunded" : "not-charged") : prepaid || status === "delivered" ? "paid" : "due";
  return { status, steps, payment, canCancel: status === "confirmed" || status === "processing", eta };
}

/** Shipment steps of an order stored online (private.espr_progress_orders writes the same descriptions). */
const DB_STEPS = [
  { key: "processing", status: "processing", prefix: "Being prepared", label: "Being prepared" },
  { key: "shipped", status: "shipped", prefix: "Shipped", label: "Shipped" },
  { key: "transit", status: "shipped", prefix: "In transit", label: "In transit" },
  { key: "out", status: "shipped", prefix: "Out for delivery", label: "Out for delivery" },
  { key: "delivered", status: "delivered", prefix: "Delivered", label: "Delivered" },
] as const;

/** Progress of an order stored online, from its recorded timeline (not a clock in the browser). */
export function dbProgress(order: LocalOrder & { db: DbOrderState }): Progress {
  const { db } = order;
  const t0 = new Date(order.createdAt);
  const find = (status: string, prefix: string) => db.events.find((e) => e.status === status && e.description.startsWith(prefix));
  const confirmed = find("confirmed", "");
  const card = order.payment.method !== "cod";
  const steps: Step[] = [
    { key: "placed", label: "Order placed", at: t0, done: true },
    ...(card ? [{ key: "paid", label: confirmed ? `Paid by ${PAYMENT_LABEL[order.payment.method]}` : "Waiting for payment", at: confirmed ? new Date(confirmed.at) : null, done: !!confirmed }] : []),
    ...DB_STEPS.map((s) => {
      const e = find(s.status, s.prefix);
      return { key: s.key, label: e ? e.description.replace(/\. Tracking number .*$/, "") : s.label, at: e ? new Date(e.at) : null, done: !!e,
        ...(s.key === "shipped" && e && db.trackingNumber ? { detail: `Tracking number ${db.trackingNumber}` } : {}) };
    }),
  ];
  const start = confirmed ? new Date(confirmed.at) : t0;
  const eta = deliveryWindow(order, start);
  const payment: Progress["payment"] = db.refunded ? "refunded"
    : db.paymentStatus === "succeeded" ? "paid"
    : db.status === "cancelled" ? "not-charged" : card ? "awaiting" : "due";
  return { status: db.status, steps, payment, canCancel: ["pending", "confirmed", "processing"].includes(db.status), eta };
}

/** Route key for an order: database id, or the order number for device-only orders. */
export const orderKey = (o: Pick<LocalOrder, "id" | "number">) => o.id ?? o.number;

/** A US order's address as stored on the device: street as details, region "ST 12345". */
function isUsLocation(raw: unknown): boolean {
  if (typeof raw !== "object" || raw === null) return false;
  const o = raw as Record<string, unknown>;
  const ok = (k: string) => typeof o[k] === "string" && (o[k] as string).length > 0 && (o[k] as string).length <= 120;
  return ok("place") && ok("city") && ok("details") && typeof o.region === "string" && /^[A-Z]{2} \d{5}(-\d{4})?$/.test(o.region);
}

/** Parse untrusted stored orders; anything malformed is dropped. */
export function parseOrders(raw: string | null): LocalOrder[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw) as unknown;
    if (!Array.isArray(data)) return [];
    return data.filter((o): o is LocalOrder => {
      if (typeof o !== "object" || o === null) return false;
      const x = o as LocalOrder;
      return typeof x.number === "string" && /^ES\d{10}$/.test(x.number) && !Number.isNaN(Date.parse(x.createdAt)) &&
        typeof x.name === "string" && typeof x.phone === "string" && (!!parseLocation(x.location) || isUsLocation(x.location)) &&
        Array.isArray(x.lines) && /^\d+$/.test(String(x.totalPesewas)) && typeof x.payment?.method === "string";
    }).slice(0, 50);
  } catch {
    return [];
  }
}

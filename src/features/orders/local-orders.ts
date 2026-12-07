import { lineTotal } from "@/lib/money/format";
import { parseLocation, quoteFor, type DeliveryLocation } from "@/features/delivery/location";
import type { CartLine } from "@/features/cart/cart-model";
import type { OrderStatus } from "./status";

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
  totalPesewas: string;
  payment: { method: PaymentMethod; network?: MomoNetwork; account?: string; reference: string };
  cancelledAt?: string;
};

/** Minutes after placing when each step completes (fast clock for the simulation). */
export const STEP_MINUTES = { processing: 1, shipped: 3, delivered: 6 } as const;

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  momo: "Mobile Money",
  card: "Card",
  cod: "Pay on delivery",
};

/** "024 123 4567", "0241234567", "+233 24 123 4567" → "+233241234567"; null if not a Ghana mobile number. */
export function normaliseGhanaPhone(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if (d.startsWith("233")) d = d.slice(3);
  if (d.startsWith("0")) d = d.slice(1);
  return /^[2-5]\d{8}$/.test(d) ? `+233${d}` : null;
}

export function formatGhanaPhone(e164: string): string {
  const d = e164.replace(/^\+233/, "0");
  return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
}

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

export type Step = { key: "placed" | "paid" | "processing" | "shipped" | "delivered"; label: string; at: Date | null; done: boolean };

export type Progress = {
  status: OrderStatus;
  steps: Step[];
  payment: "paid" | "due" | "refunded" | "not-charged";
  canCancel: boolean;
  /** Expected delivery window (dates) for display. */
  eta: [Date, Date];
};

const addMinutes = (d: Date, m: number) => new Date(d.getTime() + m * 60_000);
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);

export function orderProgress(order: LocalOrder, now = new Date()): Progress {
  const t0 = new Date(order.createdAt);
  const prepaid = order.payment.method !== "cod";
  const { days } = quoteFor(order.location);
  const eta: [Date, Date] = [addDays(t0, days[0]), addDays(t0, days[1])];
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

/** Route key for an order: database id, or the order number for device-only orders. */
export const orderKey = (o: Pick<LocalOrder, "id" | "number">) => o.id ?? o.number;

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
        typeof x.name === "string" && typeof x.phone === "string" && !!parseLocation(x.location) &&
        Array.isArray(x.lines) && /^\d+$/.test(String(x.totalPesewas)) && typeof x.payment?.method === "string";
    }).slice(0, 50);
  } catch {
    return [];
  }
}

"use client";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { DeliveryLocation } from "@/features/delivery/location";
import type { CartLine } from "@/features/cart/cart-model";
import { normaliseZip, type UsAddress } from "@/features/delivery/us-address";
import type { LocalOrder, PaymentMethod } from "./local-orders";
import { asOrderStatus } from "./status";

/**
 * Orders stored in the database (when the site is connected to Supabase). Shoppers without an
 * account get a guest session (anonymous sign-in) so their orders belong to them under RLS.
 * Prices, stock and totals are decided by public.place_order, never by the browser.
 */
type Client = NonNullable<ReturnType<typeof getSupabaseBrowserClient>>;

export const ordersClient = (): Client | null => getSupabaseBrowserClient();

const displayNumber = (n: number) => `ES${String(n).padStart(6, "0")}`;

/** Customer-friendly message for a failed checkout. */
export function checkoutErrorMessage(message: string | undefined): string {
  const m = message ?? "";
  const sold = /Out of stock: (.+)$/.exec(m);
  if (sold) return `Sorry, ${sold[1]} has just sold out. Update your cart and try again.`;
  if (m.includes("Item unavailable")) return "An item in your cart is no longer available. Update your cart and try again.";
  if (m.includes("TVs do not ship")) return "TVs ship to the 48 contiguous states and Washington, D.C. only. Remove the TV or choose another address.";
  if (m.includes("Invalid address")) return "Please check your delivery address and phone number.";
  return "We couldn't place your order. Check your connection and try again.";
}

async function userId(sb: Client, createGuest: boolean): Promise<string | null> {
  const { data } = await sb.auth.getSession();
  if (data.session) return data.session.user.id;
  if (!createGuest) return null;
  const { data: anon, error } = await sb.auth.signInAnonymously();
  if (error || !anon.user) throw new Error("guest session");
  return anon.user.id;
}

const items = (lines: Pick<CartLine, "variantId" | "quantity">[]) => lines.map((x) => ({ variant_id: x.variantId, quantity: x.quantity }));

export async function placeDbOrder(sb: Client, input: {
  checkoutKey: string; name: string; email?: string; phone: string; location: DeliveryLocation; usAddress?: UsAddress;
  lines: Pick<CartLine, "variantId" | "quantity">[]; method: PaymentMethod;
}): Promise<string> {
  await userId(sb, true);
  const l = input.location;
  const us = input.usAddress;
  const { data, error } = await sb.rpc("place_order", {
    p_checkout_key: input.checkoutKey,
    p_items: items(input.lines),
    p_address: us
      ? {
          country: "US", recipient_name: input.name.trim(), phone: input.phone, email: input.email || null, address_line: us.line1.trim(),
          address_line2: us.line2?.trim() || null, city: us.city.trim(), region: us.state, postal_code: normaliseZip(us.zip) ?? us.zip.trim(),
        }
      : {
          recipient_name: input.name.trim(), phone: input.phone, place: l.place, city: l.city, region: l.region,
          address_line: l.details ?? "", digital_address: l.digitalAddress ?? null, lat: l.lat ?? null, lon: l.lon ?? null,
        },
    p_payment_method: input.method,
  });
  if (error || !data) throw new Error(checkoutErrorMessage(error?.message));
  return data;
}

export type UsQuote = { subtotal: bigint; shipping: bigint; tax: bigint; total: bigint };

/** Shipping and sales tax for a US address, from public.quote_order (the same rules checkout charges). */
export async function quoteUsOrder(sb: Client, lines: Pick<CartLine, "variantId" | "quantity">[], to: { state: string; zip: string }): Promise<UsQuote> {
  await userId(sb, true);
  const { data, error } = await sb.rpc("quote_order", { p_items: items(lines), p_address: { country: "US", region: to.state, postal_code: to.zip } });
  if (error || !data || typeof data !== "object" || Array.isArray(data)) {
    const m = error?.message ?? "";
    throw new Error(m.includes("TVs do not ship") || m.includes("Item unavailable") ? checkoutErrorMessage(m) : "We couldn't calculate shipping. Check the address and try again.");
  }
  const q = data as Record<string, unknown>;
  const n = (k: string) => BigInt(String(q[k] ?? 0));
  return { subtotal: n("subtotal"), shipping: n("shipping"), tax: n("tax"), total: n("total") };
}

type Row = {
  id: string; order_number: number; created_at: string; status: string; delivery_address: unknown;
  subtotal_pesewas: number; delivery_fee_pesewas: number; tax_pesewas: number; total_pesewas: number | null;
  order_items: { variant_id: string; product_name: string; variant_name: string; unit_price_pesewas: number; quantity: number; product_variants: { products: { slug: string } | null } | null }[];
  tracking_number: string | null;
  order_events: { status: string; description: string | null; created_at: string }[];
  payment_transactions: { payment_method: string; provider: string; status: string; provider_reference: string | null; transaction_type: string }[];
};

function toOrder(r: Row): LocalOrder {
  const a = (r.delivery_address ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof a[k] === "string" ? (a[k] as string) : undefined);
  const num = (k: string) => (typeof a[k] === "number" ? (a[k] as number) : undefined);
  const pay = r.payment_transactions.find((p) => p.transaction_type === "payment");
  const cancelled = r.order_events.find((e) => e.status === "cancelled");
  return {
    id: r.id,
    number: displayNumber(r.order_number),
    createdAt: r.created_at,
    name: str("recipient_name") ?? "",
    phone: str("phone") ?? "",
    location: str("country") === "US"
      ? {
          // US: street lines as details; "City, ST 12345" from place/city and region.
          place: str("city") ?? "", city: str("city") ?? "", region: [str("region"), str("postal_code")].filter(Boolean).join(" "),
          details: [str("address_line"), str("address_line2")].filter(Boolean).join(", "),
        }
      : {
          place: str("place") ?? "", city: str("city") ?? "", region: str("region") ?? "",
          details: str("address_line"), digitalAddress: str("digital_address"), lat: num("lat"), lon: num("lon"),
        },
    lines: r.order_items.map((i) => ({
      variantId: i.variant_id, productSlug: i.product_variants?.products?.slug ?? "", productName: i.product_name,
      variantName: i.variant_name, pricePesewas: String(i.unit_price_pesewas), quantity: i.quantity,
    })),
    subtotalPesewas: String(r.subtotal_pesewas),
    deliveryPesewas: String(r.delivery_fee_pesewas),
    ...(r.tax_pesewas ? { taxPesewas: String(r.tax_pesewas) } : {}),
    totalPesewas: String(r.total_pesewas ?? r.subtotal_pesewas + r.delivery_fee_pesewas + (r.tax_pesewas ?? 0)),
    payment: { method: (pay?.payment_method ?? "cod") as PaymentMethod, reference: pay?.provider_reference ?? "" },
    ...(cancelled ? { cancelledAt: cancelled.created_at } : {}),
    db: {
      status: asOrderStatus(r.status),
      ...(r.tracking_number ? { trackingNumber: r.tracking_number } : {}),
      events: [...r.order_events].sort((a, b) => a.created_at.localeCompare(b.created_at)).map((e) => ({ status: e.status, description: e.description ?? "", at: e.created_at })),
      provider: pay?.provider ?? "",
      paymentStatus: pay?.status ?? "",
      refunded: r.payment_transactions.some((p) => p.transaction_type === "refund" && p.status === "succeeded"),
    },
  };
}

/** The shopper's orders, newest first; [] when they have no session yet. */
export async function fetchDbOrders(sb: Client): Promise<LocalOrder[]> {
  const uid = await userId(sb, false);
  if (!uid) return [];
  await sb.rpc("progress_my_orders");
  const { data, error } = await sb
    .from("orders")
    .select("id, order_number, created_at, status, delivery_address, subtotal_pesewas, delivery_fee_pesewas, tax_pesewas, total_pesewas, tracking_number, order_items(variant_id, product_name, variant_name, unit_price_pesewas, quantity, product_variants(products(slug))), order_events(status, description, created_at), payment_transactions(payment_method, provider, status, provider_reference, transaction_type)")
    .eq("user_id", uid)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data as unknown as Row[]).map(toOrder);
}

/** Make sure the shopper has a session (a guest session if needed) so their order belongs to them. */
export async function ensureSession(sb: Client): Promise<void> {
  await userId(sb, true);
}

/**
 * Cancel an order. Card orders paid through Stripe are refunded by the store's server first;
 * unpaid ones have their payment cancelled there, then the shopper's session cancels the order.
 */
export async function cancelDbOrder(sb: Client, order: Pick<LocalOrder, "id" | "db">): Promise<void> {
  const id = order.id!;
  if (order.db?.provider === "stripe") {
    const res = await fetch("/api/orders/cancel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: id }) });
    const body = (await res.json().catch(() => ({}))) as { result?: string; error?: string };
    if (!res.ok) throw new Error(body.error ?? "We couldn't cancel this order. Try again.");
    if (body.result === "cancelled") return;
  }
  const { error } = await sb.rpc("cancel_my_order", { p_order_id: id });
  if (error) throw new Error(error.message.includes("no longer") ? "This order can no longer be cancelled." : "We couldn't cancel this order. Try again.");
}

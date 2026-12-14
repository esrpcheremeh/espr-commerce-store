"use client";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { DeliveryLocation } from "@/features/delivery/location";
import type { CartLine } from "@/features/cart/cart-model";
import { normaliseZip, type UsAddress } from "@/features/delivery/us-address";
import type { LocalOrder, PaymentMethod } from "./local-orders";
import { refusalMessage } from "@/features/checkout/refusal";
import { ORDER_SELECT, toOrder, type OrderRow } from "./order-row";

/**
 * Orders stored in the database (when the site is connected to Supabase). Shoppers without an
 * account get a guest session (anonymous sign-in) so their orders belong to them under RLS.
 * Prices, stock and totals are decided by public.place_order, never by the browser.
 */
type Client = NonNullable<ReturnType<typeof getSupabaseBrowserClient>>;

export const ordersClient = (): Client | null => getSupabaseBrowserClient();

/** Customer-friendly message for a failed checkout. */
export function checkoutErrorMessage(message: string | undefined): string {
  return refusalMessage(message, "We couldn't place your order. Check your connection and try again.");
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

/** A US order's charges from the database; `tvInches` is the largest TV (0 when none), for the delivery estimate. */
export type UsQuote = { subtotal: bigint; shipping: bigint; tax: bigint; recyclingFee: bigint; total: bigint; tvInches: number };

/**
 * Shipping, sales tax and the California e-waste fee for a US address, from public.quote_order (the
 * same rules checkout charges). The street line lets it refuse TVs to PO boxes before payment.
 */
export async function quoteUsOrder(sb: Client, lines: Pick<CartLine, "variantId" | "quantity">[], to: { state: string; zip: string; line1?: string }): Promise<UsQuote> {
  await userId(sb, true);
  const { data, error } = await sb.rpc("quote_order", { p_items: items(lines), p_address: { country: "US", region: to.state, postal_code: to.zip, address_line: to.line1 ?? "" } });
  if (error || !data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error(refusalMessage(error?.message, "We couldn't calculate shipping. Check the address and try again."));
  }
  const q = data as Record<string, unknown>;
  const n = (k: string) => BigInt(String(q[k] ?? 0));
  return { subtotal: n("subtotal"), shipping: n("shipping"), tax: n("tax"), recyclingFee: n("recyclingFee"), total: n("total"), tvInches: Number(q.tvInches ?? 0) };
}

/** The shopper's orders, newest first; [] when they have no session yet. */
export async function fetchDbOrders(sb: Client): Promise<LocalOrder[]> {
  const uid = await userId(sb, false);
  if (!uid) return [];
  await sb.rpc("progress_my_orders");
  const { data, error } = await sb
    .from("orders")
    .select(ORDER_SELECT)
    .eq("user_id", uid)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data as unknown as OrderRow[]).map(toOrder);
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

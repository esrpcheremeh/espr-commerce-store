"use client";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { DeliveryLocation } from "@/features/delivery/location";
import type { CartLine } from "@/features/cart/cart-model";
import type { LocalOrder, PaymentMethod } from "./local-orders";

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

export async function placeDbOrder(sb: Client, input: {
  checkoutKey: string; name: string; phone: string; location: DeliveryLocation;
  lines: Pick<CartLine, "variantId" | "quantity">[]; method: PaymentMethod;
}): Promise<string> {
  await userId(sb, true);
  const l = input.location;
  const { data, error } = await sb.rpc("place_order", {
    p_checkout_key: input.checkoutKey,
    p_items: input.lines.map((x) => ({ variant_id: x.variantId, quantity: x.quantity })),
    p_address: {
      recipient_name: input.name.trim(), phone: input.phone, place: l.place, city: l.city, region: l.region,
      address_line: l.details ?? "", digital_address: l.digitalAddress ?? null, lat: l.lat ?? null, lon: l.lon ?? null,
    },
    p_payment_method: input.method,
  });
  if (error || !data) throw new Error(checkoutErrorMessage(error?.message));
  return data;
}

type Row = {
  id: string; order_number: number; created_at: string; status: string; delivery_address: unknown;
  subtotal_pesewas: number; delivery_fee_pesewas: number; total_pesewas: number | null;
  order_items: { variant_id: string; product_name: string; variant_name: string; unit_price_pesewas: number; quantity: number; product_variants: { products: { slug: string } | null } | null }[];
  order_events: { status: string; created_at: string }[];
  payment_transactions: { payment_method: string; provider_reference: string | null; transaction_type: string }[];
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
    location: {
      place: str("place") ?? "", city: str("city") ?? "", region: str("region") ?? "",
      details: str("address_line"), digitalAddress: str("digital_address"), lat: num("lat"), lon: num("lon"),
    },
    lines: r.order_items.map((i) => ({
      variantId: i.variant_id, productSlug: i.product_variants?.products?.slug ?? "", productName: i.product_name,
      variantName: i.variant_name, pricePesewas: String(i.unit_price_pesewas), quantity: i.quantity,
    })),
    subtotalPesewas: String(r.subtotal_pesewas),
    deliveryPesewas: String(r.delivery_fee_pesewas),
    totalPesewas: String(r.total_pesewas ?? r.subtotal_pesewas + r.delivery_fee_pesewas),
    payment: { method: (pay?.payment_method ?? "cod") as PaymentMethod, reference: pay?.provider_reference ?? "" },
    ...(cancelled ? { cancelledAt: cancelled.created_at } : {}),
  };
}

/** The shopper's orders, newest first; [] when they have no session yet. */
export async function fetchDbOrders(sb: Client): Promise<LocalOrder[]> {
  const uid = await userId(sb, false);
  if (!uid) return [];
  await sb.rpc("progress_my_orders");
  const { data, error } = await sb
    .from("orders")
    .select("id, order_number, created_at, status, delivery_address, subtotal_pesewas, delivery_fee_pesewas, total_pesewas, order_items(variant_id, product_name, variant_name, unit_price_pesewas, quantity, product_variants(products(slug))), order_events(status, created_at), payment_transactions(payment_method, provider_reference, transaction_type)")
    .eq("user_id", uid)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data as unknown as Row[]).map(toOrder);
}

export async function cancelDbOrder(sb: Client, id: string): Promise<void> {
  const { error } = await sb.rpc("cancel_my_order", { p_order_id: id });
  if (error) throw new Error(error.message.includes("no longer") ? "This order can no longer be cancelled." : "We couldn't cancel this order. Try again.");
}

import "server-only";
import Stripe from "stripe";
import { z } from "zod";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import type { SupabaseServerClient } from "@/lib/supabase/server";
import { stripeStatus } from "@/server/config/stripe";

/**
 * Stripe card payments for US checkout (ADR 0004, embedded Payment Element). The browser never
 * decides an amount or marks an order paid: the database prices the order, the PaymentIntent is
 * created here for that total, and the order is confirmed only after Stripe reports the payment
 * succeeded (signed webhook, or this server reading the PaymentIntent from Stripe).
 */

export type StripeCheckout = { stripe: Stripe; db: NonNullable<ReturnType<typeof createSupabaseServiceClient>>; testMode: boolean };

/** Stripe and the server database client, or null until the owner has added the keys. */
export function stripeCheckout(env: Record<string, string | undefined> = process.env): StripeCheckout | null {
  const status = stripeStatus(env);
  const db = createSupabaseServiceClient();
  if (!status.ready || !db || !env.STRIPE_SECRET_KEY) return null;
  return { stripe: new Stripe(env.STRIPE_SECRET_KEY, { maxNetworkRetries: 2, appInfo: { name: "Hug Choice store" } }), db, testMode: status.secretKey === "test" };
}

const displayNumber = (n: number) => `ES${String(n).padStart(6, "0")}`;

export const checkoutInput = z.object({
  checkoutKey: z.string().regex(/^[A-Za-z0-9_-]{8,100}$/),
  name: z.string().trim().min(2).max(80),
  email: z.email().max(254).optional(),
  phone: z.string().regex(/^\+1[2-9]\d{2}[2-9]\d{6}$/),
  address: z.object({
    line1: z.string().trim().min(3).max(200),
    line2: z.string().trim().max(60).optional(),
    city: z.string().trim().min(2).max(60),
    state: z.string().regex(/^[A-Z]{2}$/),
    zip: z.string().regex(/^\d{5}(-\d{4})?$/),
  }),
  items: z.array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(20) })).min(1).max(50),
});
export type CheckoutInput = z.infer<typeof checkoutInput>;

export type StartResult =
  | { status: "pay"; orderId: string; orderNumber: string; clientSecret: string; amount: number; testMode: boolean }
  | { status: "paid"; orderId: string; orderNumber: string };

/** Customer-safe message for a database refusal (same wording as the simulated checkout). */
export function checkoutRefusal(message: string | undefined): string {
  const m = message ?? "";
  const sold = /Out of stock: (.+)$/.exec(m);
  if (sold) return `Sorry, ${sold[1]} has just sold out. Update your cart and try again.`;
  if (m.includes("Item unavailable")) return "An item in your cart is no longer available. Update your cart and try again.";
  if (m.includes("TVs do not ship")) return "TVs ship to the 48 contiguous states and Washington, D.C. only. Remove the TV or choose another address.";
  if (m.includes("Invalid address")) return "Please check your delivery address and phone number.";
  return "We couldn't start your payment. Check your connection and try again.";
}

export class CheckoutError extends Error {}

/** Create (or resume) the pending order and its PaymentIntent for a verified user. */
export async function startStripeCheckout(ctx: StripeCheckout, userId: string, input: CheckoutInput): Promise<StartResult> {
  const { data, error } = await ctx.db.rpc("espr_place_stripe_order", {
    p_user_id: userId,
    p_checkout_key: input.checkoutKey,
    p_items: input.items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
    p_address: {
      country: "US", recipient_name: input.name, phone: input.phone, email: input.email ?? null, address_line: input.address.line1,
      address_line2: input.address.line2 || null, city: input.address.city, region: input.address.state, postal_code: input.address.zip,
    },
    p_test_mode: ctx.testMode,
  });
  const order = data?.[0];
  if (error || !order) throw new CheckoutError(checkoutRefusal(error?.message));
  const orderNumber = displayNumber(order.order_number);
  if (order.provider !== "stripe") throw new CheckoutError("This checkout was already used. Refresh the page and try again.");
  if (order.status !== "pending") return { status: "paid", orderId: order.order_id, orderNumber };

  let intent: Stripe.PaymentIntent;
  if (order.intent_id) {
    intent = await ctx.stripe.paymentIntents.retrieve(order.intent_id);
  } else {
    intent = await ctx.stripe.paymentIntents.create({
      amount: Number(order.total),
      currency: order.currency.toLowerCase(),
      automatic_payment_methods: { enabled: true },
      description: `Hug Choice order ${orderNumber}`,
      metadata: { order_id: order.order_id, order_number: orderNumber },
      shipping: {
        name: input.name, phone: input.phone,
        address: { line1: input.address.line1, line2: input.address.line2 || undefined, city: input.address.city, state: input.address.state, postal_code: input.address.zip, country: "US" },
      },
    }, { idempotencyKey: `pi:${order.order_id}` });
    const attached = await ctx.db.rpc("espr_attach_stripe_intent", { p_order_id: order.order_id, p_intent_id: intent.id });
    if (attached.error) throw new CheckoutError("We couldn't start your payment. Try again.");
  }
  if (intent.status === "succeeded") {
    await applyPaymentIntent(ctx, intent);
    return { status: "paid", orderId: order.order_id, orderNumber };
  }
  if (intent.status === "canceled" || !intent.client_secret) throw new CheckoutError("This payment was cancelled. Refresh the page to start again.");
  return { status: "pay", orderId: order.order_id, orderNumber, clientSecret: intent.client_secret, amount: intent.amount, testMode: ctx.testMode };
}

/**
 * Record what Stripe says about a PaymentIntent. A succeeded payment confirms the order (exact
 * amount and currency only); if the order was cancelled first, the payment is refunded.
 */
export async function applyPaymentIntent(ctx: StripeCheckout, intent: Stripe.PaymentIntent): Promise<string> {
  if (intent.status !== "succeeded") return intent.status;
  const { data, error } = await ctx.db.rpc("espr_confirm_stripe_payment", {
    p_intent_id: intent.id, p_amount: intent.amount_received || intent.amount, p_currency: intent.currency,
  });
  if (error) throw new Error("confirm failed");
  if (data === "refund") {
    const orderId = intent.metadata.order_id;
    if (!orderId) throw new Error("refund without order");
    const refund = await ctx.stripe.refunds.create({ payment_intent: intent.id, reason: "requested_by_customer" }, { idempotencyKey: `refund:${orderId}` });
    const recorded = await ctx.db.rpc("espr_record_stripe_refund", { p_order_id: orderId, p_refund_id: refund.id });
    if (recorded.error) throw new Error("refund not recorded");
    return "refunded";
  }
  return data ?? "unknown";
}

type OwnedPayment = { orderId: string; status: string; intentId: string | null; paymentStatus: string };

/** The order's card payment, read with the customer's own session (row-level security: their orders only). */
async function ownedStripePayment(userDb: SupabaseServerClient, userId: string, orderId: string): Promise<OwnedPayment | null> {
  const { data } = await userDb.from("orders")
    .select("id, status, user_id, payment_transactions(provider, provider_reference, status, transaction_type)")
    .eq("id", orderId).eq("user_id", userId).maybeSingle();
  if (!data) return null;
  const pay = (data.payment_transactions ?? []).find((p) => p.transaction_type === "payment" && p.provider === "stripe");
  if (!pay) return null;
  return { orderId: data.id, status: data.status, intentId: pay.provider_reference, paymentStatus: pay.status };
}

/** After the customer pays: read the PaymentIntent from Stripe and confirm the order now (the webhook does the same). */
export async function syncOrderPayment(ctx: StripeCheckout, userDb: SupabaseServerClient, userId: string, orderId: string): Promise<{ status: string } | null> {
  const owned = await ownedStripePayment(userDb, userId, orderId);
  if (!owned) return null;
  if (!owned.intentId || owned.status !== "pending") return { status: owned.status };
  const intent = await ctx.stripe.paymentIntents.retrieve(owned.intentId);
  if (intent.metadata.order_id !== orderId) return null;
  const result = await applyPaymentIntent(ctx, intent);
  return { status: result === "confirmed" || result === "already" ? "confirmed" : result };
}

/**
 * Cancel a card order for its owner. Paid: refund at Stripe, then cancel and restock in one database
 * call. Unpaid: cancel the PaymentIntent so it can no longer be paid; the customer's own session then
 * cancels the order (returns "unpaid").
 */
export async function cancelCardOrder(ctx: StripeCheckout, userDb: SupabaseServerClient, userId: string, orderId: string): Promise<"cancelled" | "unpaid" | "not-found" | "too-late"> {
  const owned = await ownedStripePayment(userDb, userId, orderId);
  if (!owned) return "not-found";
  if (!["pending", "confirmed", "processing", "cancelled"].includes(owned.status)) return "too-late";
  if (owned.paymentStatus === "succeeded" && owned.intentId) {
    const refund = await ctx.stripe.refunds.create({ payment_intent: owned.intentId, reason: "requested_by_customer" }, { idempotencyKey: `refund:${orderId}` });
    const { error } = await ctx.db.rpc("espr_cancel_paid_order", { p_order_id: orderId, p_user_id: userId, p_refund_id: refund.id });
    if (error) throw new Error(error.message.includes("no longer") ? "too-late" : "cancel failed");
    return "cancelled";
  }
  if (owned.intentId) {
    try { await ctx.stripe.paymentIntents.cancel(owned.intentId); } catch { /* already cancelled or paid: the webhook refunds a late payment */ }
  }
  return "unpaid";
}

/** Daily: cancel card orders left unpaid for a day, release their stock, and cancel their PaymentIntents. */
export async function expireUnpaidOrders(ctx: StripeCheckout): Promise<number> {
  const { data, error } = await ctx.db.rpc("espr_expire_unpaid_orders", { p_older_than: "1 day" });
  if (error) throw new Error("expire failed");
  for (const row of data ?? []) {
    if (!row.intent_id) continue;
    try { await ctx.stripe.paymentIntents.cancel(row.intent_id); } catch { /* already cancelled; a late payment is refunded by the webhook */ }
  }
  return data?.length ?? 0;
}

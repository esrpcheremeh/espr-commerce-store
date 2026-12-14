import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { catalogChanged } from "@/features/catalog/server/cache";
import { applyPaymentIntent, stripeCheckout } from "@/features/checkout/server/stripe-checkout";

export const dynamic = "force-dynamic";

/**
 * Stripe webhook (Dashboard → Developers → Webhooks, URL /api/webhooks/stripe, event payment_intent.succeeded). The
 * Stripe-Signature header is verified with STRIPE_WEBHOOK_SECRET before anything is read; a failure
 * answers 500 so Stripe retries. Confirming is idempotent, so repeated events change nothing.
 */
export async function POST(request: NextRequest) {
  const ctx = stripeCheckout();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!ctx || !secret) return NextResponse.json({ error: "not configured" }, { status: 503 });
  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "missing signature" }, { status: 400 });
  let event: Stripe.Event;
  try {
    event = ctx.stripe.webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }
  try {
    if (event.type === "payment_intent.succeeded") { await applyPaymentIntent(ctx, event.data.object); catalogChanged(); }
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "processing failed" }, { status: 500 });
  }
}

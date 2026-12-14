import { NextResponse, type NextRequest } from "next/server";
import { checkoutInput, CheckoutError, startStripeCheckout, stripeCheckout } from "@/features/checkout/server/stripe-checkout";
import { catalogChanged } from "@/features/catalog/server/cache";
import { routeUser } from "@/features/checkout/server/route-user";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Start (or resume) card payment for the customer's order: returns the PaymentIntent client secret. */
export async function POST(request: NextRequest) {
  const ctx = stripeCheckout();
  if (!ctx) return json({ error: "Card payments are not set up yet." }, 503);
  const who = await routeUser();
  if (!who) return json({ error: "Your session expired. Refresh the page and try again." }, 401);
  const parsed = checkoutInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Please check your delivery address and phone number." }, 400);
  try {
    const started = await startStripeCheckout(ctx, who.userId, parsed.data);
    catalogChanged(); // the order now holds stock
    return json(started);
  } catch (e) {
    return json({ error: e instanceof CheckoutError ? e.message : "We couldn't start your payment. Try again." }, e instanceof CheckoutError ? 409 : 502);
  }
}

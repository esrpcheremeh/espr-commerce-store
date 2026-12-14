import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { cancelCardOrder, stripeCheckout } from "@/features/checkout/server/stripe-checkout";
import { catalogChanged } from "@/features/catalog/server/cache";
import { routeUser } from "@/features/checkout/server/route-user";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const body = z.object({ orderId: z.uuid() });

/** Cancel a card order: refunded at Stripe when paid ("cancelled"); unpaid ones answer "unpaid" for the customer's session to cancel. */
export async function POST(request: NextRequest) {
  const ctx = stripeCheckout();
  if (!ctx) return json({ error: "unavailable" }, 503);
  const who = await routeUser();
  if (!who) return json({ error: "unauthorized" }, 401);
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  try {
    const result = await cancelCardOrder(ctx, who.userDb, who.userId, parsed.data.orderId);
    if (result === "not-found") return json({ error: "not found" }, 404);
    if (result === "too-late") return json({ error: "This order can no longer be cancelled." }, 409);
    catalogChanged(); // stock returned
    return json({ result });
  } catch (e) {
    return json({ error: e instanceof Error && e.message === "too-late" ? "This order can no longer be cancelled." : "We couldn't cancel this order. Try again." }, 502);
  }
}

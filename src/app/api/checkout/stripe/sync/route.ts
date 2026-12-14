import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { stripeCheckout, syncOrderPayment } from "@/features/checkout/server/stripe-checkout";
import { routeUser } from "@/features/checkout/server/route-user";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const body = z.object({ orderId: z.uuid() });

/** After paying: the server asks Stripe for the payment's state and confirms the order (never the browser). */
export async function POST(request: NextRequest) {
  const ctx = stripeCheckout();
  if (!ctx) return json({ error: "unavailable" }, 503);
  const who = await routeUser();
  if (!who) return json({ error: "unauthorized" }, 401);
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  try {
    const result = await syncOrderPayment(ctx, who.userDb, who.userId, parsed.data.orderId);
    return result ? json(result) : json({ error: "not found" }, 404);
  } catch {
    return json({ error: "failed" }, 502);
  }
}

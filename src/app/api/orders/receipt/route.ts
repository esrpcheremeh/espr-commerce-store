import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { routeUser } from "@/features/checkout/server/route-user";
import { orderReceipt } from "@/features/orders/server/order-receipt";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const body = z.object({ orderId: z.uuid(), send: z.boolean().optional() });

/**
 * The private link for one of the customer's own orders (receipt QR code) and, with `send`, the
 * receipt emailed to them. Answers the real outcome: sent, failed, unavailable or no-email.
 */
export async function POST(request: NextRequest) {
  const who = await routeUser();
  if (!who) return json({ error: "unauthorized" }, 401);
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  const result = await orderReceipt(who.userDb, parsed.data.orderId, parsed.data.send === true);
  if (!result) return json({ error: "not found" }, 404);
  return json(result);
}

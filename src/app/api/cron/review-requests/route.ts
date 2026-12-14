import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { catalogChanged } from "@/features/catalog/server/cache";
import { runReviewRequests } from "@/features/reviews/server/review-requests";
import { expireUnpaidOrders, stripeCheckout } from "@/features/checkout/server/stripe-checkout";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorised(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  if (!secret || secret.length < 32) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Daily store jobs (vercel.json "crons"): review request emails, and cancelling card orders left
 * unpaid for a day (stock released). Only Vercel Cron, which sends CRON_SECRET, may run it.
 */
export async function GET(request: NextRequest) {
  if (!authorised(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const result: Record<string, unknown> = {};
  let failed = false;
  try { result.reviews = await runReviewRequests(); } catch { result.reviews = { status: "failed" }; failed = true; }
  const stripe = stripeCheckout();
  try { result.unpaidOrders = stripe ? { status: "done", cancelled: await expireUnpaidOrders(stripe) } : { status: "not-configured" }; catalogChanged(); } catch { result.unpaidOrders = { status: "failed" }; failed = true; }
  return NextResponse.json(result, { status: failed ? 500 : 200, headers: { "Cache-Control": "no-store" } });
}

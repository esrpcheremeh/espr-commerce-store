import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { runReviewRequests } from "@/features/reviews/server/review-requests";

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

/** Daily review request emails (vercel.json "crons"). Only Vercel Cron, which sends CRON_SECRET, may run it. */
export async function GET(request: NextRequest) {
  if (!authorised(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    return NextResponse.json(await runReviewRequests(), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}

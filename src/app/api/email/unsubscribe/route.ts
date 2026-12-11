import { NextResponse, type NextRequest } from "next/server";
import { verifyUnsubscribeToken } from "@/features/reviews/unsubscribe-token";
import { optOutOfReviewEmails } from "@/features/reviews/server/review-requests";

export const dynamic = "force-dynamic";

/**
 * One-click unsubscribe (RFC 8058, the email's List-Unsubscribe header) used by email apps'
 * "Unsubscribe" button: POST with the signed token. A plain visit (GET) only opens the confirmation
 * page, so link scanners cannot unsubscribe anyone.
 */
export async function POST(request: NextRequest) {
  const userId = verifyUnsubscribeToken(request.nextUrl.searchParams.get("t"), process.env.CRON_SECRET);
  if (!userId) return NextResponse.json({ error: "invalid_link" }, { status: 400 });
  return (await optOutOfReviewEmails(userId)) ? new NextResponse(null, { status: 204 }) : NextResponse.json({ error: "failed" }, { status: 503 });
}

export function GET(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/unsubscribe";
  return NextResponse.redirect(url, 303);
}

import { NextResponse, type NextRequest } from "next/server";
import { verifyOffersUnsubscribeToken } from "@/features/marketing/offers-unsubscribe-token";
import { unsubscribeContact } from "@/features/marketing/server/email-marketing";

export const dynamic = "force-dynamic";

/** One-click unsubscribe (RFC 8058) for marketing emails: POST with the signed token. A visit (GET) only opens the confirmation page. */
export async function POST(request: NextRequest) {
  const id = verifyOffersUnsubscribeToken(request.nextUrl.searchParams.get("t"), process.env.CRON_SECRET);
  if (!id) return NextResponse.json({ error: "invalid_link" }, { status: 400 });
  return (await unsubscribeContact(id)) ? new NextResponse(null, { status: 204 }) : NextResponse.json({ error: "failed" }, { status: 503 });
}

export function GET(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/unsubscribe/offers";
  return NextResponse.redirect(url, 303);
}

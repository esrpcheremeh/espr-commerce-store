import { NextResponse, type NextRequest } from "next/server";
import { currencyForCountry } from "@/lib/money/local-currency";
import { getRates, RATES_SOURCE } from "@/server/config/fx-rates";

/**
 * The visitor's country (from the hosting edge, never stored) and today's rates, so the browser can
 * show approximate local prices beside the real ones. Pages stay pre-rendered.
 */
export async function GET(req: NextRequest) {
  const country = (req.headers.get("x-vercel-ip-country") ?? "").slice(0, 2).toUpperCase() || null;
  const rates = await getRates();
  return NextResponse.json(
    { country, currency: currencyForCountry(country), rates, source: RATES_SOURCE },
    { headers: { "Cache-Control": "private, max-age=3600", Vary: "x-vercel-ip-country" } },
  );
}

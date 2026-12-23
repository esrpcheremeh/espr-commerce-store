import "server-only";
import { z } from "zod";
import { MARKET } from "@/config/market";
import type { Rates } from "@/lib/money/local-currency";
import { previewFixturesEnabled } from "./flags";

/**
 * Daily exchange rates for showing approximate local prices. Source: the free open-access feed of
 * ExchangeRate-API (no key, no cost; attribution shown next to the currency choice), cached for 12
 * hours. When it is unavailable the store simply shows its own prices: nothing is estimated.
 */
const FEED = (base: string) => `https://open.er-api.com/v6/latest/${base}`;
export const RATES_SOURCE = { name: "Exchange Rate API", url: "https://www.exchangerate-api.com" } as const;

const Feed = z.object({
  result: z.literal("success"),
  base_code: z.string().length(3),
  time_last_update_utc: z.string().max(80),
  rates: z.record(z.string().regex(/^[A-Z]{3}$/), z.number().positive().finite()),
});

/** Fixed example rates for preview and test builds only (never production). */
const PREVIEW: Rates = { base: "USD", updated: "Preview rates", rates: { USD: 1, KES: 129, EUR: 0.92, GBP: 0.79, GHS: 15.5, NGN: 1550, JPY: 150, CAD: 1.36 } };

export async function getRates(): Promise<Rates | null> {
  if (previewFixturesEnabled()) return MARKET.currency === "USD" ? PREVIEW : null;
  try {
    const res = await fetch(FEED(MARKET.currency), { next: { revalidate: 43_200 }, signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const data = Feed.safeParse(await res.json());
    if (!data.success || data.data.base_code !== MARKET.currency) return null;
    return { base: data.data.base_code, rates: data.data.rates, updated: data.data.time_last_update_utc };
  } catch {
    return null;
  }
}

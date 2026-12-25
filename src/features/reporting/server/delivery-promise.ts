import "server-only";
import { tvInches } from "@/config/us-policies";
import { TIME_ZONE } from "@/config/locale";
import { displayNumber } from "@/features/orders/order-row";
import type { AdminContext } from "@/server/auth/viewer";
import { todayIn } from "../periods";
import { promisedBy, summarizePromise, type PromiseOrder, type PromiseSummary } from "../delivery-promise";

type Row = {
  id: string; order_number: number; status: string; is_simulated: boolean; created_at: string; delivery_address: unknown;
  order_events: { status: string; description: string | null; created_at: string }[];
  order_items: { variant_name: string; product_variants: { attributes: unknown; products: { categories: { slug: string } | null } | null } | null }[];
};

const first = (r: Row, status: string, prefix = "") =>
  r.order_events.filter((e) => e.status === status && (e.description ?? "").startsWith(prefix)).map((e) => new Date(e.created_at)).sort((a, b) => a.getTime() - b.getTime())[0] ?? null;

/** Recorded order history turned into promise checks (paid, shipped and delivered times from order events). */
export function toPromiseOrder(r: Row): PromiseOrder {
  const paid = first(r, "confirmed") ?? new Date(r.created_at);
  const tv = Math.max(0, ...r.order_items.map((i) => tvInches(i.product_variants?.products?.categories?.slug, i.product_variants?.attributes, i.variant_name)));
  const a = (r.delivery_address ?? {}) as Record<string, unknown>;
  const place = [a.city, a.region].filter((x) => typeof x === "string" && x).join(", ");
  return {
    id: r.id, number: displayNumber(r.order_number), status: r.status as PromiseOrder["status"], paidAt: paid,
    shippedAt: first(r, "shipped", "Shipped"), deliveredAt: first(r, "delivered"), promised: promisedBy(paid, tv), isTest: r.is_simulated, place,
  };
}

/** Promise figures for orders delivered between `from` and `to` (US Eastern days) and every open order now. */
export async function getDeliveryPromise(ctx: AdminContext, from: string, to: string, now = new Date()): Promise<PromiseSummary | null> {
  if (ctx.mode !== "live") return null;
  // Orders delivered in the period were paid at most a few weeks before it starts.
  const earliest = new Date(Date.parse(`${from}T00:00:00Z`) - 45 * 86_400_000).toISOString();
  const { data, error } = await ctx.supabase.from("orders")
    .select("id, order_number, status, is_simulated, created_at, delivery_address, order_events(status, description, created_at), order_items(variant_name, product_variants(attributes, products(categories(slug))))")
    .or(`status.in.(confirmed,processing,shipped),and(status.eq.delivered,created_at.gte.${earliest})`);
  if (error) throw new Error("Delivery figures are temporarily unavailable.");
  const inPeriod = (d: Date) => { const day = todayIn(TIME_ZONE, d); return day >= from && day <= to; };
  return summarizePromise(((data ?? []) as unknown as Row[]).map(toPromiseOrder), now, inPeriod);
}

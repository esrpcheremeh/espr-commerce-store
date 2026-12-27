import "server-only";
import { tvInches } from "@/config/us-policies";
import { pastPromise, promisedBy } from "../delivery-promise";
import type { AdminContext } from "@/server/auth/viewer";
import { RUNNING_OUT_DAYS, THIN_MARGIN, daysLeft, type RunningOut, type TodayInput } from "../today";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const PACE_DAYS = 14;

type OpenOrder = {
  status: string; created_at: string;
  order_events: { status: string; created_at: string }[];
  order_items: { variant_name: string; product_variants: { attributes: unknown; products: { categories: { slug: string } | null } | null } | null }[];
};

/**
 * Figures behind the "Today" list, read with the admin's own session (RLS: admins only). Preview
 * mode has no store records, so it returns nothing to do rather than invented work.
 */
export async function getTodayInput(ctx: AdminContext, now = new Date()): Promise<TodayInput | null> {
  if (ctx.mode !== "live") return null;
  const db = ctx.supabase;
  const since = (ms: number) => new Date(now.getTime() - ms).toISOString();
  const [open, variants, sold, costs, reviews] = await Promise.all([
    db.from("orders")
      .select("status, created_at, order_events(status, created_at), order_items(variant_name, product_variants(attributes, products(categories(slug))))")
      .in("status", ["pending", "confirmed", "processing", "shipped"])
      // Store-made test orders (some held at a status for demos) are not real work.
      .eq("is_simulated", false),
    db.from("product_variants").select("id, name, stock_quantity, price_pesewas, products!inner(id, name, status)").eq("is_active", true).eq("products.status", "active"),
    db.from("order_items").select("variant_id, quantity, orders!inner(status, created_at)").gte("orders.created_at", since(PACE_DAYS * DAY)).in("orders.status", ["confirmed", "processing", "shipped", "delivered"]),
    db.from("variant_costs").select("variant_id, unit_cost_pesewas, set_at").order("set_at", { ascending: false }),
    db.from("product_reviews").select("id", { count: "exact", head: true }).lte("rating", 2).eq("is_example", false).gte("created_at", since(7 * DAY)),
  ]);
  if (open.error || variants.error || sold.error || reviews.error) throw new Error("Today's list is temporarily unavailable.");

  // Orders: paid time is the confirmation event (else the order time).
  let lateDeliveries = 0, overdueToShip = 0, oldestWait = 0, staleUnpaid = 0;
  for (const o of (open.data ?? []) as unknown as OpenOrder[]) {
    const placed = new Date(o.created_at);
    const confirmed = o.order_events.filter((e) => e.status === "confirmed").map((e) => new Date(e.created_at)).sort((a, b) => a.getTime() - b.getTime())[0];
    const paid = confirmed ?? placed;
    if (o.status === "pending") {
      if (now.getTime() - placed.getTime() >= 2 * HOUR) staleUnpaid += 1;
    } else if (o.status === "shipped") {
      const tv = Math.max(0, ...o.order_items.map((i) => tvInches(i.product_variants?.products?.categories?.slug, i.product_variants?.attributes, i.variant_name)));
      if (pastPromise(promisedBy(paid, tv), now)) lateDeliveries += 1;
    } else {
      const waited = now.getTime() - paid.getTime();
      if (waited >= DAY) { overdueToShip += 1; oldestWait = Math.max(oldestWait, Math.floor(waited / HOUR)); }
    }
  }

  // Stock: units sold per variant over the pace window.
  const units = new Map<string, number>();
  for (const s of sold.data ?? []) units.set(s.variant_id, (units.get(s.variant_id) ?? 0) + s.quantity);
  const latestCost = new Map<string, number>();
  for (const c of costs.error ? [] : costs.data ?? []) if (!latestCost.has(c.variant_id)) latestCost.set(c.variant_id, c.unit_cost_pesewas);

  let soldOut = 0, thinMargins = 0;
  const runningOut: RunningOut[] = [];
  for (const v of variants.data ?? []) {
    const product = v.products as unknown as { id: string; name: string };
    const name = v.name && v.name !== "Default" ? `${product.name} (${v.name})` : product.name;
    if (v.stock_quantity <= 0) soldOut += 1;
    else {
      const perDay = (units.get(v.id) ?? 0) / PACE_DAYS;
      if (daysLeft(v.stock_quantity, perDay) <= RUNNING_OUT_DAYS) runningOut.push({ name, stock: v.stock_quantity, perDay, href: `/admin/products/${product.id}/edit` });
    }
    const cost = latestCost.get(v.id);
    if (cost !== undefined && v.price_pesewas > 0 && (v.price_pesewas - cost) / v.price_pesewas < THIN_MARGIN) thinMargins += 1;
  }

  return { lateDeliveries, overdueToShip, oldestWaitHours: oldestWait, soldOut, runningOut, staleUnpaid, lowReviews: reviews.count ?? 0, thinMargins };
}

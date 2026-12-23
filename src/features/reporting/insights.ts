/**
 * Rule-based store insights (owner-approved 2026-12-23: free, data-based; no paid AI). Each insight
 * restates a figure the database already returned and links to its records. Nothing is predicted
 * or estimated, and an insight is only produced when its figures exist.
 */
export type Insight = { id: string; tone: "good" | "watch" | "info"; text: string; href: string };

export type InsightInput = {
  days: number;
  net: number; netBefore: number;
  orders: number; ordersBefore: number;
  newCustomers: number; returningCustomers: number;
  topState: { name: string; valuePesewas: number } | null;
  totalStateValuePesewas: number;
  bestSeller: { name: string; units: number; href: string } | null;
  slowMovers: number;
  lowStock: number;
  toShip: number;
  hoursToShip: number | null;
  formatMoney: (cents: number) => string;
};

const pct = (a: number, b: number) => Math.round(((a - b) / b) * 100);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function buildInsights(i: InsightInput, max = 4): Insight[] {
  const out: Insight[] = [];
  const range = i.days === 14 ? "" : `?range=${i.days}`;
  const join = (q: string) => (range ? `${range}&${q}` : `?${q}`);

  if (i.toShip > 0 && i.hoursToShip !== null && i.hoursToShip > 48) {
    out.push({ id: "slow-shipping", tone: "watch", text: `Orders take ${(i.hoursToShip / 24).toFixed(1)} days on average to ship, and ${plural(i.toShip, "paid order is", "paid orders are")} waiting now.`, href: "/admin/orders?status=confirmed" });
  }
  if (i.netBefore > 0 && i.net !== i.netBefore) {
    const g = pct(i.net, i.netBefore);
    if (Math.abs(g) >= 10) {
      out.push({ id: "net-trend", tone: g > 0 ? "good" : "watch", text: `Net collections are ${g > 0 ? "up" : "down"} ${Math.abs(g)}% on the previous ${i.days} days (${i.formatMoney(i.net)} vs ${i.formatMoney(i.netBefore)}).`, href: `/admin/reports${range}` });
    }
  }
  if (i.lowStock > 0 && i.bestSeller) {
    out.push({ id: "low-stock", tone: "watch", text: `${plural(i.lowStock, "item is", "items are")} at or below the reorder level. Check stock before your best seller runs out.`, href: "/admin/inventory?filter=low" });
  }
  if (i.bestSeller && i.bestSeller.units > 0) {
    out.push({ id: "best-seller", tone: "good", text: `${i.bestSeller.name} is your best seller, with ${plural(i.bestSeller.units, "unit")} sold in the last ${i.days} days.`, href: i.bestSeller.href });
  }
  if (i.topState && i.totalStateValuePesewas > 0) {
    const share = Math.round((i.topState.valuePesewas / i.totalStateValuePesewas) * 100);
    if (share >= 25) out.push({ id: "top-state", tone: "info", text: `${i.topState.name} brought in ${share}% of order value in this period.`, href: `/admin/reports${range}` });
  }
  const buyers = i.newCustomers + i.returningCustomers;
  if (buyers >= 3) {
    out.push({ id: "repeat", tone: "info", text: `${Math.round((i.returningCustomers / buyers) * 100)}% of buyers were returning customers (${i.returningCustomers} of ${buyers}).`, href: `/admin/reports${join("tab=customers")}` });
  }
  if (i.slowMovers > 0 && i.orders > 0) {
    out.push({ id: "slow-movers", tone: "watch", text: `${plural(i.slowMovers, "product")} in stock had no sales in the last ${i.days} days. Consider featuring ${i.slowMovers === 1 ? "it" : "them"} in an offer.`, href: `/admin/reports${join("tab=products")}` });
  }
  return out.slice(0, max);
}

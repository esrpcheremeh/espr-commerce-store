/**
 * "Today": the admin's ranked to-do list (owner 2026-12-25). Each item restates a count or figure
 * read from the store's records and links to where it is fixed. The only projection is days of stock
 * left, worked out from the units actually sold in the last 14 days and labelled as such. An item
 * appears only when its count is above zero; with nothing to do the list says so.
 */
export type TodayItem = {
  id: string;
  /** urgent: a customer is already affected; soon: will affect one shortly; check: worth a look. */
  level: "urgent" | "soon" | "check";
  text: string;
  action: string;
  href: string;
};

export type RunningOut = { name: string; stock: number; perDay: number; href: string };

export type TodayInput = {
  /** Shipped orders past the latest date promised to the customer. */
  lateDeliveries: number;
  /** Paid orders not shipped 24 hours or more after payment, and the oldest wait in hours. */
  overdueToShip: number;
  oldestWaitHours: number;
  /** Active items with nothing left to sell. */
  soldOut: number;
  /** Items selling at a pace that empties stock within a week. */
  runningOut: RunningOut[];
  /** Orders still waiting for payment two hours after they were placed. */
  staleUnpaid: number;
  /** Customer reviews of 1 or 2 stars in the last 7 days (example reviews excluded). */
  lowReviews: number;
  /** Active items whose price leaves less than THIN_MARGIN over their recorded cost. */
  thinMargins: number;
};

export const THIN_MARGIN = 0.15;
/** Days of stock at or below which an item is listed. */
export const RUNNING_OUT_DAYS = 7;

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function daysLeft(stock: number, perDay: number): number {
  return perDay > 0 ? Math.floor(stock / perDay) : Infinity;
}

export function buildToday(i: TodayInput, max = 6): TodayItem[] {
  const out: TodayItem[] = [];
  if (i.lateDeliveries > 0) {
    out.push({ id: "late", level: "urgent", text: `${plural(i.lateDeliveries, "shipped order")} ${i.lateDeliveries === 1 ? "is" : "are"} past the delivery date promised to the customer`, action: "Check with the carrier", href: "/admin/orders?status=shipped" });
  }
  if (i.overdueToShip > 0) {
    const wait = i.oldestWaitHours >= 48 ? `${Math.floor(i.oldestWaitHours / 24)} days` : `${i.oldestWaitHours} hours`;
    out.push({ id: "ship", level: "urgent", text: `${plural(i.overdueToShip, "paid order")} not shipped after 24 hours (oldest waiting ${wait})`, action: "Ship now", href: "/admin/orders?status=confirmed" });
  }
  if (i.soldOut > 0) {
    out.push({ id: "soldout", level: "soon", text: `${plural(i.soldOut, "item")} sold out and still listed`, action: "Restock", href: "/admin/inventory?filter=low" });
  }
  for (const r of [...i.runningOut].sort((a, b) => daysLeft(a.stock, a.perDay) - daysLeft(b.stock, b.perDay)).slice(0, 2)) {
    const d = daysLeft(r.stock, r.perDay);
    const pace = r.perDay >= 1 ? `sells ${Math.round(r.perDay)} a day` : `sells about ${Math.round(r.perDay * 7)} a week`;
    out.push({ id: `stock-${r.href}-${r.name}`, level: "soon", text: `${r.name} ${pace} and has ${r.stock} left: about ${plural(Math.max(d, 0), "day")} of stock at the last 14 days' pace`, action: "Reorder", href: r.href });
  }
  if (i.staleUnpaid > 0) {
    out.push({ id: "unpaid", level: "check", text: `${plural(i.staleUnpaid, "order")} still unpaid 2 hours after checkout`, action: "Review", href: "/admin/orders?status=pending" });
  }
  if (i.lowReviews > 0) {
    out.push({ id: "reviews", level: "check", text: `${plural(i.lowReviews, "new 1–2 star review")} in the last 7 days`, action: "Read and reply", href: "/admin/reviews" });
  }
  if (i.thinMargins > 0) {
    out.push({ id: "margin", level: "check", text: `${plural(i.thinMargins, "item")} priced less than ${Math.round(THIN_MARGIN * 100)}% above cost`, action: "Check prices", href: "/admin/reports?tab=products" });
  }
  return out.slice(0, max);
}

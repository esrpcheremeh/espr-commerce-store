import { US_SHIPPING, usDeliveryWindow } from "@/config/us-policies";

/**
 * Delivery promise check (owner 2026-12-25). Every order is promised the window the customer saw:
 * processing plus the carrier's business days from payment (usDeliveryWindow, TV-aware). An order is
 * on time when it is delivered by the end of the last promised day. Figures come only from recorded
 * order events; nothing is estimated beyond the store's own shipping policy.
 */
const DAY = 86_400_000;

/** Last day promised to the customer, from when the order was paid. */
export function promisedBy(paidAt: Date, largestTvInches: number): Date {
  return usDeliveryWindow(paidAt, largestTvInches)[1];
}

/** True once the whole promised day has passed. */
export function pastPromise(promised: Date, at: Date): boolean {
  return at.getTime() > promised.getTime() + DAY;
}

/** When the order should have been handed to the carrier to arrive on time (end of processing). */
export function shipBy(paidAt: Date): Date {
  return addBusinessDays(paidAt, US_SHIPPING.processingDays);
}

function addBusinessDays(from: Date, days: number): Date {
  const d = new Date(from.getTime());
  let left = days;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) left -= 1;
  }
  return d;
}

export type PromiseOrder = {
  id: string;
  number: string;
  status: "confirmed" | "processing" | "shipped" | "delivered";
  paidAt: Date;
  shippedAt: Date | null;
  deliveredAt: Date | null;
  promised: Date;
  /** Store-made (simulated) orders move in minutes, so they are counted separately. */
  isTest: boolean;
  place: string;
};

export type AtRisk = PromiseOrder & { reason: "late" | "due-today" | "ship-late" };

export type PromiseSummary = {
  delivered: number;
  onTime: number;
  late: number;
  /** Whole percent, or null with no delivered orders. */
  onTimeRate: number | null;
  atRisk: AtRisk[];
  testOrders: number;
};

/**
 * `deliveredInPeriod` decides which delivered orders count toward the on-time rate; open orders are
 * always checked against now.
 */
export function summarizePromise(orders: PromiseOrder[], now: Date, deliveredInPeriod: (d: Date) => boolean): PromiseSummary {
  const real = orders.filter((o) => !o.isTest);
  const delivered = real.filter((o) => o.status === "delivered" && o.deliveredAt && deliveredInPeriod(o.deliveredAt));
  const late = delivered.filter((o) => pastPromise(o.promised, o.deliveredAt!)).length;
  const atRisk: AtRisk[] = [];
  for (const o of real) {
    if (o.status === "delivered") continue;
    if (pastPromise(o.promised, now)) atRisk.push({ ...o, reason: "late" });
    else if (now.getTime() >= o.promised.getTime() - DAY) atRisk.push({ ...o, reason: "due-today" });
    else if (o.status !== "shipped" && now.getTime() > shipBy(o.paidAt).getTime()) atRisk.push({ ...o, reason: "ship-late" });
  }
  const order = { late: 0, "due-today": 1, "ship-late": 2 } as const;
  atRisk.sort((a, b) => order[a.reason] - order[b.reason] || a.promised.getTime() - b.promised.getTime());
  return {
    delivered: delivered.length,
    onTime: delivered.length - late,
    late,
    onTimeRate: delivered.length ? Math.round(((delivered.length - late) / delivered.length) * 100) : null,
    atRisk,
    testOrders: orders.length - real.length,
  };
}

export const RISK_LABEL: Record<AtRisk["reason"], string> = {
  late: "Past the promised date",
  "due-today": "Due within a day",
  "ship-late": "Not shipped in time",
};

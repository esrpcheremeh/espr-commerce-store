import { describe, expect, it } from "vitest";
import { pastPromise, promisedBy, shipBy, summarizePromise, type PromiseOrder } from "./delivery-promise";

// Monday 10:00 UTC
const mon = new Date("2026-12-14T10:00:00Z");
const h = (n: number) => new Date(mon.getTime() + n * 3_600_000);
const order = (o: Partial<PromiseOrder>): PromiseOrder => ({
  id: o.id ?? "x", number: o.number ?? "ES1", status: "confirmed", paidAt: mon, shippedAt: null, deliveredAt: null,
  promised: promisedBy(mon, 0), isTest: false, place: "Austin, TX", ...o,
});

describe("delivery promise", () => {
  it("promises the policy window from payment, skipping weekends", () => {
    expect(promisedBy(mon, 0).getUTCDay()).not.toBe(0);
    expect(promisedBy(mon, 0) > mon).toBe(true);
    expect(promisedBy(mon, 75) >= promisedBy(mon, 0)).toBe(true);
    expect(shipBy(mon).toISOString()).toBe("2026-12-15T10:00:00.000Z");
  });

  it("counts a delivery as late only after the whole promised day", () => {
    const p = promisedBy(mon, 0);
    expect(pastPromise(p, new Date(p.getTime() + 3_600_000))).toBe(false);
    expect(pastPromise(p, new Date(p.getTime() + 25 * 3_600_000))).toBe(true);
  });

  it("works out the on-time rate from real delivered orders in the period", () => {
    const p = promisedBy(mon, 0);
    const s = summarizePromise([
      order({ id: "a", status: "delivered", deliveredAt: h(30) }),
      order({ id: "b", status: "delivered", deliveredAt: new Date(p.getTime() + 3 * 86_400_000) }),
      order({ id: "t", status: "delivered", deliveredAt: h(1), isTest: true }),
    ], h(400), () => true);
    expect(s).toMatchObject({ delivered: 2, onTime: 1, late: 1, onTimeRate: 50, testOrders: 1, atRisk: [] });
  });

  it("lists open orders at risk, worst first", () => {
    const p = promisedBy(mon, 0);
    const now = new Date(p.getTime() - 2 * 3_600_000);
    const s = summarizePromise([
      order({ id: "ship", paidAt: h(-24 * 2), promised: new Date(now.getTime() + 3 * 86_400_000) }),
      order({ id: "due", status: "shipped", shippedAt: h(20) }),
      order({ id: "late", status: "shipped", promised: new Date(now.getTime() - 2 * 86_400_000) }),
      order({ id: "fine", status: "shipped", paidAt: now, promised: promisedBy(now, 0) }),
    ], now, () => true);
    expect(s.atRisk.map((o) => [o.id, o.reason])).toEqual([["late", "late"], ["due", "due-today"], ["ship", "ship-late"]]);
    expect(s.onTimeRate).toBeNull();
  });
});

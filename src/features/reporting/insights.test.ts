import { describe, expect, it } from "vitest";
import { buildInsights, type InsightInput } from "./insights";

const base: InsightInput = {
  days: 14, net: 0, netBefore: 0, orders: 0, ordersBefore: 0, newCustomers: 0, returningCustomers: 0,
  topState: null, totalStateValuePesewas: 0, bestSeller: null, slowMovers: 0, lowStock: 0, toShip: 0, hoursToShip: null,
  formatMoney: (c) => `$${(c / 100).toFixed(2)}`,
};

describe("buildInsights", () => {
  it("says nothing without figures", () => {
    expect(buildInsights(base)).toEqual([]);
  });

  it("reports growth only against a previous figure and above 10%", () => {
    expect(buildInsights({ ...base, net: 12000, netBefore: 0 }).map((i) => i.id)).not.toContain("net-trend");
    expect(buildInsights({ ...base, net: 10500, netBefore: 10000 }).map((i) => i.id)).not.toContain("net-trend");
    const [up] = buildInsights({ ...base, net: 12000, netBefore: 10000 });
    expect(up).toMatchObject({ id: "net-trend", tone: "good" });
    expect(up!.text).toContain("up 20%");
    expect(buildInsights({ ...base, net: 8000, netBefore: 10000, days: 30 })[0]).toMatchObject({ tone: "watch", href: "/admin/reports?range=30" });
  });

  it("states shares from real totals and keeps the period in links", () => {
    const list = buildInsights({ ...base, days: 30, orders: 4, newCustomers: 2, returningCustomers: 2, slowMovers: 3,
      topState: { name: "Texas", valuePesewas: 5000 }, totalStateValuePesewas: 10000 });
    expect(list.find((i) => i.id === "top-state")!.text).toBe("Texas brought in 50% of order value in this period.");
    expect(list.find((i) => i.id === "repeat")!.href).toBe("/admin/reports?range=30&tab=customers");
    expect(list.find((i) => i.id === "slow-movers")!.text).toContain("3 products");
  });

  it("limits the list", () => {
    const list = buildInsights({ ...base, net: 20000, netBefore: 10000, orders: 3, newCustomers: 3, returningCustomers: 1, slowMovers: 2, lowStock: 1, toShip: 2, hoursToShip: 60,
      bestSeller: { name: "TV", units: 3, href: "/admin/products/x" }, topState: { name: "Ohio", valuePesewas: 9000 }, totalStateValuePesewas: 10000 });
    expect(list).toHaveLength(4);
    expect(list[0]!.id).toBe("slow-shipping");
  });
});

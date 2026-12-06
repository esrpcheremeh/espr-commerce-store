import { describe, expect, it } from "vitest";
import { createOrder, momoNetwork, normaliseGhanaPhone, orderProgress, orderTotals, parseOrders, STEP_MINUTES } from "./local-orders";

const line = { variantId: "v", productSlug: "p", productName: "P", variantName: "V", pricePesewas: "10000", quantity: 2 };
const accra = { place: "East Legon", city: "Accra", region: "Greater Accra", details: "12 Lagos Ave" };
const at = (o: { createdAt: string }, min: number) => new Date(Date.parse(o.createdAt) + min * 60_000);

describe("order to cash", () => {
  it("normalises Ghana phone numbers and detects the MoMo network", () => {
    expect(normaliseGhanaPhone("024 123 4567")).toBe("+233241234567");
    expect(normaliseGhanaPhone("+233 20 123 4567")).toBe("+233201234567");
    expect(normaliseGhanaPhone("12345")).toBeNull();
    expect(momoNetwork("+233241234567")).toBe("MTN");
    expect(momoNetwork("+233501234567")).toBe("Telecel");
    expect(momoNetwork("+233271234567")).toBe("AirtelTigo");
  });

  it("charges delivery by zone with free delivery from GHS 1,000", () => {
    expect(orderTotals([line], "Greater Accra").delivery).toBe(2500n);
    expect(orderTotals([line], "Ashanti").delivery).toBe(4500n);
    expect(orderTotals([line], "Upper West").delivery).toBe(6500n);
    expect(orderTotals([{ ...line, quantity: 10 }], "Upper West").delivery).toBe(0n);
  });

  it("moves a prepaid order from paid to delivered", () => {
    const o = createOrder({ name: "Ama", phone: "+233241234567", location: accra, lines: [line], payment: { method: "momo", network: "MTN" } });
    expect(o.totalPesewas).toBe("22500");
    expect(o.number).toMatch(/^ES\d{10}$/);
    expect(orderProgress(o, at(o, 0)).status).toBe("confirmed");
    expect(orderProgress(o, at(o, 0)).payment).toBe("paid");
    expect(orderProgress(o, at(o, STEP_MINUTES.shipped)).status).toBe("shipped");
    const done = orderProgress(o, at(o, STEP_MINUTES.delivered));
    expect(done.status).toBe("delivered");
    expect(done.canCancel).toBe(false);
    expect(done.steps.every((s) => s.done)).toBe(true);
  });

  it("collects pay-on-delivery at delivery and refunds cancelled prepaid orders", () => {
    const cod = createOrder({ name: "Kofi", phone: "+233501234567", location: accra, lines: [line], payment: { method: "cod" } });
    expect(orderProgress(cod, at(cod, 1)).payment).toBe("due");
    expect(orderProgress(cod, at(cod, STEP_MINUTES.delivered)).payment).toBe("paid");
    const paid = createOrder({ name: "Ama", phone: "+233241234567", location: accra, lines: [line], payment: { method: "card" } });
    const cancelled = { ...paid, cancelledAt: at(paid, 0.5).toISOString() };
    const p = orderProgress(cancelled, at(paid, 10));
    expect(p.status).toBe("cancelled");
    expect(p.payment).toBe("refunded");
  });

  it("drops malformed stored orders", () => {
    const o = createOrder({ name: "Ama", phone: "+233241234567", location: accra, lines: [line], payment: { method: "momo" } });
    expect(parseOrders(JSON.stringify([o, { number: "x" }, null]))).toHaveLength(1);
    expect(parseOrders("not json")).toEqual([]);
  });
});

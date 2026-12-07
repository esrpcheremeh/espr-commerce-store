import { afterEach, describe, expect, it, vi } from "vitest";
import { trackAd } from "./ads";

describe("ad events", () => {
  afterEach(() => { delete (globalThis as { window?: unknown }).window; });

  it("does nothing until the ad tags are loaded (no consent, no IDs)", () => {
    expect(() => trackAd({ name: "view_item", item: { id: "rice", name: "Rice", pricePesewas: "4500" } })).not.toThrow();
  });

  it("sends values in cedis with product ids, never personal details", () => {
    const fbq = vi.fn();
    const gtag = vi.fn();
    (globalThis as { window?: unknown }).window = { fbq, gtag };
    trackAd({ name: "purchase", orderId: "o1", valuePesewas: "46900", items: [{ id: "headphones", name: "Headphones", pricePesewas: "45000", quantity: 1 }] });
    expect(fbq).toHaveBeenCalledWith("track", "Purchase", expect.objectContaining({ currency: "GHS", value: 469, content_ids: ["headphones"] }));
    expect(gtag).toHaveBeenCalledWith("event", "purchase", expect.objectContaining({ currency: "GHS", value: 469, transaction_id: "o1" }));
  });
});

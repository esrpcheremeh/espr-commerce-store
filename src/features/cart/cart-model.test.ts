import { describe, expect, it } from "vitest";
import { EMPTY_CART, MAX_LINE_QUANTITY, addLine, applyServerChanges, itemCount, parseCart, reconcile, removeLine, setQuantity } from "./cart-model";

const line = { variantId: "v1", productSlug: "pan", productName: "Pan", variantName: "28 cm", pricePesewas: "21000" };

describe("cart model", () => {
  it("adds, merges, clamps and removes lines", () => {
    let s = addLine(EMPTY_CART, line, 2);
    s = addLine(s, line, 1);
    expect(s.lines).toHaveLength(1);
    expect(itemCount(s)).toBe(3);
    s = setQuantity(s, "v1", 999);
    expect(s.lines[0]?.quantity).toBe(MAX_LINE_QUANTITY);
    s = setQuantity(s, "v1", 0);
    expect(s.lines).toHaveLength(0);
    expect(removeLine(addLine(EMPTY_CART, line, 1), "v1").lines).toHaveLength(0);
  });

  it("drops malformed persisted data", () => {
    expect(parseCart("not json")).toEqual(EMPTY_CART);
    expect(parseCart(JSON.stringify({ lines: [{ ...line, quantity: 2 }, { ...line, variantId: "x", pricePesewas: "1.5", quantity: 1 }, { foo: 1 }] })).lines).toHaveLength(1);
    expect(parseCart(JSON.stringify({ lines: [{ ...line, quantity: -1 }] })).lines).toHaveLength(0);
  });

  it("reconciles with server prices and stock", () => {
    const s = addLine(addLine(addLine(EMPTY_CART, line, 1), { ...line, variantId: "v2" }, 1), { ...line, variantId: "v3" }, 1);
    const r = reconcile(s, [
      { variantId: "v1", pricePesewas: "22000", inStock: true, productName: "Pan", variantName: "28 cm", productSlug: "pan" },
      { variantId: "v2", pricePesewas: "21000", inStock: false, productName: "Pan", variantName: "28 cm", productSlug: "pan" },
    ]);
    expect(r.map((l) => l.status)).toEqual(["price-changed", "out-of-stock", "unavailable"]);
    expect(r[0]?.pricePesewas).toBe("22000");
    expect(r[0]?.previousPricePesewas).toBe("21000");
  });
  it("applies store changes to the cart on its own: removes sold-out and discontinued items, updates prices", () => {
    const s = addLine(addLine(addLine(EMPTY_CART, line, 2), { ...line, variantId: "v2", productName: "Lid" }, 1), { ...line, variantId: "v3", productName: "Laptop" }, 1);
    const applied = applyServerChanges(s, [
      { variantId: "v1", pricePesewas: "19900", inStock: true, productName: "Pan", variantName: "28 cm", productSlug: "pan" },
      { variantId: "v2", pricePesewas: "21000", inStock: false, productName: "Lid", variantName: "28 cm", productSlug: "pan" },
    ]);
    expect(applied?.next.lines).toEqual([{ ...line, pricePesewas: "19900", quantity: 2 }]);
    expect(applied?.updates).toEqual([
      { kind: "price", productName: "Pan", fromPesewas: "21000", toPesewas: "19900" },
      { kind: "removed", productName: "Lid", reason: "sold-out" },
      { kind: "removed", productName: "Laptop", reason: "unavailable" },
    ]);
    // Nothing to change: no write, so no loop.
    expect(applyServerChanges(applied!.next, [{ variantId: "v1", pricePesewas: "19900", inStock: true, productName: "Pan", variantName: "28 cm", productSlug: "pan" }])).toBeNull();
  });

  it("carries the server's verified original price onto the line for display", () => {
    const r = reconcile(addLine(EMPTY_CART, line, 1), [{ variantId: "v1", pricePesewas: "21000", compareAtPesewas: "25000", inStock: true, productName: "Pan", variantName: "28 cm", productSlug: "pan" }]);
    expect(r[0]).toMatchObject({ status: "ok", compareAtPesewas: "25000" });
  });
});

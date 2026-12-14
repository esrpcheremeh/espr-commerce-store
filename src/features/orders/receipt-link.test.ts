import { describe, expect, it } from "vitest";
import { nameSlug, receiptPath } from "./receipt-link";

describe("receipt link path", () => {
  it("reads as the order number and the customer's name", () => {
    expect(receiptPath("ES2612149941", "Jane Doe")).toBe("/receipt/ES2612149941/jane-doe");
  });
  it("keeps names to plain letters and numbers", () => {
    expect(nameSlug("  José  O'Neil-Smith ")).toBe("jose-o-neil-smith");
    expect(nameSlug("Zoë Ångström")).toBe("zoe-angstrom");
    expect(nameSlug("")).toBe("customer");
    expect(nameSlug("李")).toBe("customer");
    expect(nameSlug("a".repeat(60)).length).toBe(40);
  });
});

import { describe, expect, it } from "vitest";
import { paymentLabel } from "./payment-label";

describe("paymentLabel", () => {
  it("names the method and type without provider details", () => {
    expect(paymentLabel({ method: "card", type: "payment" })).toBe("Card payment");
    expect(paymentLabel({ method: "card", type: "refund" })).toBe("Card refund");
    expect(paymentLabel({ method: "other", type: "refund" })).toBe("Payment refund");
  });
});

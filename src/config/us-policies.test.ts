import { describe, expect, it } from "vitest";
import { US_SHIPPING, usShippingCents } from "./us-policies";

describe("US shipping charge", () => {
  it("charges the flat rate below the threshold and nothing at or above it", () => {
    expect(usShippingCents(1299)).toBe(US_SHIPPING.flatRateCents);
    expect(usShippingCents(3499)).toBe(599);
    expect(usShippingCents(3500)).toBe(0);
    expect(usShippingCents(21999)).toBe(0);
  });
});

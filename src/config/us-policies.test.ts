import { describe, expect, it } from "vitest";
import { US_SHIPPING, usSmallItemShippingCents } from "./us-policies";

describe("US small-item shipping", () => {
  it("charges the flat rate below the threshold and nothing at or above it", () => {
    expect(usSmallItemShippingCents(1299)).toBe(US_SHIPPING.flatRateCents);
    expect(usSmallItemShippingCents(3499)).toBe(599);
    expect(usSmallItemShippingCents(3500)).toBe(0);
  });

  it("charges nothing when there are no small items (TV-only orders pay TV shipping instead)", () => {
    expect(usSmallItemShippingCents(0)).toBe(0);
  });
});

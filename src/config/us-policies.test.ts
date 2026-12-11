import { describe, expect, it } from "vitest";
import { US_SHIPPING, US_TV_SHIPPING_ZONES, usSmallItemShippingCents, usTvShippingCents, usTvShippingZone } from "./us-policies";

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

describe("US TV shipping zones", () => {
  const contiguous = ["AL","AZ","AR","CA","CO","CT","DE","DC","FL","GA","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY"];

  it("covers the 48 contiguous states and D.C. exactly once", () => {
    const all = US_TV_SHIPPING_ZONES.flatMap((z) => [...z.states]);
    expect(all).toHaveLength(49);
    expect(new Set(all).size).toBe(49);
    expect([...all].sort()).toEqual([...contiguous].sort());
  });

  it("prices rise with distance from the warehouse and freight costs more than parcel", () => {
    for (let i = 0; i < US_TV_SHIPPING_ZONES.length; i++) {
      const z = US_TV_SHIPPING_ZONES[i]!;
      expect(z.freightCents).toBeGreaterThan(z.parcelCents);
      const prev = US_TV_SHIPPING_ZONES[i - 1];
      if (prev) {
        expect(z.parcelCents).toBeGreaterThan(prev.parcelCents);
        expect(z.freightCents).toBeGreaterThan(prev.freightCents);
      }
    }
  });

  it("charges parcel up to 55 inches and freight above, by zone", () => {
    expect(usTvShippingCents("NY", 55)).toBe(2999);
    expect(usTvShippingCents("ny ", 65)).toBe(7999);
    expect(usTvShippingCents("TX", 43)).toBe(4999);
    expect(usTvShippingCents("CA", 75)).toBe(14999);
  });

  it("does not ship TVs to Alaska, Hawaii or territories", () => {
    for (const s of ["AK", "HI", "PR", "GU", "XX"]) {
      expect(usTvShippingZone(s)).toBeNull();
      expect(usTvShippingCents(s, 32)).toBeNull();
    }
  });
});

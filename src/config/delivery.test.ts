import { describe, expect, it } from "vitest";
import { daysForKm, deliveryQuote, feeForKm, inGhana, roadKm } from "./delivery";

describe("distance-based delivery", () => {
  it("prices by road kilometre with a minimum, a long-distance rate and a cap", () => {
    expect(feeForKm(0)).toBe(1000);
    expect(feeForKm(12)).toBe(1900);
    expect(feeForKm(20)).toBe(2700);
    expect(feeForKm(265)).toBe(5700);
    expect(feeForKm(2000)).toBe(12000);
  });
  it("estimates road distance from Osu, Accra", () => {
    expect(roadKm({ lat: 5.556, lon: -0.182 })).toBe(0);
    expect(roadKm({ lat: 6.6885, lon: -1.6244 })).toBe(265);
  });
  it("uses delivery days by distance", () => {
    expect(daysForKm(30)).toEqual([1, 2]);
    expect(daysForKm(200)).toEqual([2, 3]);
    expect(daysForKm(600)).toEqual([3, 5]);
  });
  it("ignores coordinates outside Ghana and falls back to the region capital", () => {
    expect(inGhana({ lat: 51.5, lon: -0.1 })).toBe(false);
    expect(deliveryQuote({ lat: 51.5, lon: -0.1 }, "Ashanti").feePesewas).toBe(5700);
    expect(deliveryQuote({}, "Greater Accra").feePesewas).toBe(1000);
  });
});

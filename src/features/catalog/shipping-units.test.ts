import { describe, expect, it } from "vitest";
import { fromGrams, fromMillimetres, packageLabel, toGrams, toMillimetres, UNITS } from "./shipping-units";

describe("shipping units", () => {
  it("round-trips weight and size through whole grams and millimetres", () => {
    const g = toGrams("2.5")!;
    expect(fromGrams(g)).toBe("2.5");
    const mm = toMillimetres("12")!;
    expect(fromMillimetres(mm)).toBe("12");
  });
  it("treats blank as empty and rejects bad or out-of-range values", () => {
    expect(toGrams("")).toBeNull();
    expect(toGrams("abc")).toBeUndefined();
    expect(toGrams("0")).toBeUndefined();
    expect(toMillimetres("99999")).toBeUndefined();
  });
  it("labels a full package size only", () => {
    expect(packageLabel(100, 50, null)).toBeNull();
    expect(packageLabel(254, 254, 254)).toContain(UNITS.length);
  });
});

import { describe, expect, it } from "vitest";
import { datesBetween, firstName, greeting, growth, growthLabel, parseRange, periodFor, todayIn } from "./periods";

describe("dashboard periods", () => {
  it("accepts only the offered ranges and defaults to 14 days", () => {
    expect(parseRange("30")).toBe(30);
    expect(parseRange("15")).toBe(14);
    expect(parseRange(undefined)).toBe(14);
  });

  it("builds the period and the one before it", () => {
    expect(periodFor(14, "2026-12-23")).toEqual({ from: "2026-12-10", to: "2026-12-23", prevFrom: "2026-11-26", prevTo: "2026-12-09", days: 14 });
    expect(periodFor(7, "2026-03-03")).toEqual({ from: "2026-02-25", to: "2026-03-03", prevFrom: "2026-02-18", prevTo: "2026-02-24", days: 7 });
    expect(datesBetween("2026-12-30", "2027-01-02")).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
  });

  it("uses the US business day, not UTC", () => {
    // 03:00 UTC on 24 Dec is still 23 Dec in New York.
    expect(todayIn("America/New_York", new Date("2026-12-24T03:00:00Z"))).toBe("2026-12-23");
  });

  it("never invents a growth figure", () => {
    expect(growth(150, 100)).toBe(50);
    expect(growth(50, 100)).toBe(-50);
    expect(growth(10, 0)).toBeNull();
    expect(growthLabel(18)).toBe("+18%");
    expect(growthLabel(-7)).toBe("−7%");
    expect(growthLabel(0)).toBe("0%");
  });

  it("greets by the store's time of day", () => {
    expect(greeting("America/New_York", new Date("2026-12-23T14:00:00Z"))).toBe("Good morning");
    expect(greeting("America/New_York", new Date("2026-12-23T19:00:00Z"))).toBe("Good afternoon");
    expect(greeting("America/New_York", new Date("2026-12-24T01:00:00Z"))).toBe("Good evening");
    expect(firstName("  Nicholas Kioko ")).toBe("Nicholas");
    expect(firstName(null)).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { MARKETS } from "@/config/market";
import { formatMinor, parseMoneyToMinor } from "./format";

describe("money in other markets", () => {
  it("formats US dollars exactly with the symbol", () => {
    expect(formatMinor(125050, MARKETS.us)).toBe("$1,250.50");
    expect(formatMinor(5, MARKETS.us)).toBe("$0.05");
    expect(formatMinor(-250, MARKETS.us)).toBe("-$2.50");
  });
  it("keeps the approved Ghana format", () => {
    expect(formatMinor(125050, MARKETS.gh)).toMatch(/^GHS\s1,250\.50$/);
  });
  it("parses dollar amounts typed by staff", () => {
    expect(parseMoneyToMinor("$12.99")).toBe(1299n);
    expect(parseMoneyToMinor("US$ 1,000")).toBe(100000n);
    expect(parseMoneyToMinor("USD 3.5")).toBe(350n);
  });
});

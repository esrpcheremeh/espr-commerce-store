import { describe, expect, it } from "vitest";
import { formatMoney, lineTotal, sumPesewas, toPesewas } from "./format";

describe("money", () => {
  it("formats pesewas as Ghana cedis exactly", () => {
    expect(formatMoney(125050)).toMatch(/1,250\.50$/);
    expect(formatMoney(5)).toMatch(/0\.05$/);
    expect(formatMoney("99999999999999999")).toMatch(/999,999,999,999,999\.99$/);
    expect(formatMoney(0)).toMatch(/0\.00$/);
    expect(formatMoney(-250)).toMatch(/^-.*2\.50$/);
  });
  it("uses the cedi currency", () => {
    expect(formatMoney(100)).toMatch(/GHS/);
  });
  it("rejects fractional or malformed pesewas", () => {
    expect(() => toPesewas(1.5)).toThrow();
    expect(() => toPesewas("12.30")).toThrow();
  });
  it("sums and multiplies without floating point error", () => {
    expect(sumPesewas([10, "20", 30n])).toBe(60n);
    expect(lineTotal(1999, 3)).toBe(5997n);
    expect(() => lineTotal(100, -1)).toThrow();
  });
});

describe("parseMoneyToMinor", () => {
  it("parses staff input exactly", async () => {
    const { parseMoneyToMinor } = await import("./format");
    expect(parseMoneyToMinor("1,250.5")).toBe(125050n);
    expect(parseMoneyToMinor("GH₵ 12")).toBe(1200n);
    expect(parseMoneyToMinor("0.05")).toBe(5n);
    expect(parseMoneyToMinor("12.345")).toBeNull();
    expect(parseMoneyToMinor("-3")).toBeNull();
    expect(parseMoneyToMinor("abc")).toBeNull();
  });
});

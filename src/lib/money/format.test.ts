import { describe, expect, it } from "vitest";
import { formatGhs, lineTotal, sumPesewas, toPesewas } from "./format";

describe("money", () => {
  it("formats pesewas as Ghana cedis exactly", () => {
    expect(formatGhs(125050)).toMatch(/1,250\.50$/);
    expect(formatGhs(5)).toMatch(/0\.05$/);
    expect(formatGhs("99999999999999999")).toMatch(/999,999,999,999,999\.99$/);
    expect(formatGhs(0)).toMatch(/0\.00$/);
    expect(formatGhs(-250)).toMatch(/^-.*2\.50$/);
  });
  it("uses the cedi currency", () => {
    expect(formatGhs(100)).toMatch(/GH₵|GHS/);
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

describe("parseCedisToPesewas", () => {
  it("parses staff input exactly", async () => {
    const { parseCedisToPesewas } = await import("./format");
    expect(parseCedisToPesewas("1,250.5")).toBe(125050n);
    expect(parseCedisToPesewas("GH₵ 12")).toBe(1200n);
    expect(parseCedisToPesewas("0.05")).toBe(5n);
    expect(parseCedisToPesewas("12.345")).toBeNull();
    expect(parseCedisToPesewas("-3")).toBeNull();
    expect(parseCedisToPesewas("abc")).toBeNull();
  });
});

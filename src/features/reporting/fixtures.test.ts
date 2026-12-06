import { describe, expect, it } from "vitest";
import { fixtureDailySales } from "./fixtures";

describe("sample sales fixtures", () => {
  it("are deterministic, integer pesewas, and net = gross - refunds", () => {
    const a = fixtureDailySales(14);
    expect(a).toEqual(fixtureDailySales(14));
    expect(a).toHaveLength(14);
    expect(a.at(-1)?.date).toBe("2026-12-06");
    for (const d of a) {
      expect(/^\d+$/.test(d.grossPesewas)).toBe(true);
      expect(BigInt(d.grossPesewas) - BigInt(d.refundsPesewas)).toBe(BigInt(d.netPesewas));
    }
  });
});

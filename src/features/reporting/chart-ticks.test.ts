import { describe, expect, it } from "vitest";
import { niceTicks } from "./components/bar-chart";
import { foldSlices } from "./chart-data";

describe("niceTicks", () => {
  it("covers the largest value with round steps from zero", () => {
    expect(niceTicks(2900)).toEqual([0, 500, 1000, 1500, 2000, 2500, 3000]);
    expect(niceTicks(3, true)).toEqual([0, 1, 2, 3]);
    expect(niceTicks(0)).toEqual([0, 1]);
    const t = niceTicks(123456);
    expect(t[0]).toBe(0);
    expect(t[t.length - 1]).toBeGreaterThanOrEqual(123456);
    expect(t.length).toBeLessThanOrEqual(8);
  });
});

describe("foldSlices", () => {
  const s = (k: string, v: number) => ({ key: k, label: k, value: v, display: String(v) });
  it("keeps the four largest and folds the rest into Other", () => {
    const out = foldSlices([s("a", 1), s("b", 9), s("c", 5), s("d", 4), s("e", 3), s("f", 2), s("z", 0)], 4, (v) => "USD " + v);
    expect(out.map((x) => x.key)).toEqual(["b", "c", "d", "e", "other"]);
    expect(out[4]).toMatchObject({ label: "Other", value: 3, display: "USD 3" });
    expect(foldSlices([s("a", 1), s("b", 2)], 4, String).map((x) => x.key)).toEqual(["b", "a"]);
  });
});

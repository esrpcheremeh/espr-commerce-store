import { describe, expect, it } from "vitest";
import { safeNext } from "./redirect";

describe("safeNext", () => {
  it("allows relative paths only", () => {
    expect(safeNext("/admin")).toBe("/admin");
    expect(safeNext("https://evil.example")).toBe("/account/orders");
    expect(safeNext("//evil.example")).toBe("/account/orders");
    expect(safeNext("/\\evil.example")).toBe("/account/orders");
    expect(safeNext(null, "/")).toBe("/");
  });
});

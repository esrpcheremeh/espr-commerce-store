import { describe, expect, it } from "vitest";
import { formatAccraDate, formatShortDay } from "./format";

describe("time", () => {
  it("presents UTC timestamps in Accra time (UTC+0, no DST)", () => {
    expect(formatAccraDate("2026-12-06T23:30:00Z", true)).toMatch(/6 Dec 2026/);
    expect(formatAccraDate("2026-12-06T23:30:00Z", true)).toMatch(/23:30/);
  });
  it("formats business dates without timezone drift", () => {
    expect(formatShortDay("2026-01-01")).toMatch(/1 Jan/);
  });
});

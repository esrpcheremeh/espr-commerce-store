import { describe, expect, it } from "vitest";
import { US_STATES } from "@/config/us-states";
import { formatUsAddress, normaliseZip, validateUsAddress } from "./us-address";

describe("US address", () => {
  it("lists the 50 states and DC once each", () => {
    expect(US_STATES).toHaveLength(51);
    expect(new Set(US_STATES.map(([c]) => c)).size).toBe(51);
  });
  it("normalises ZIP and ZIP+4", () => {
    expect(normaliseZip("10001")).toBe("10001");
    expect(normaliseZip(" 62701-1234 ")).toBe("62701-1234");
    expect(normaliseZip("627011234")).toBe("62701-1234");
    expect(normaliseZip("1234")).toBeNull();
    expect(normaliseZip("ABCDE")).toBeNull();
  });
  it("validates required fields", () => {
    expect(validateUsAddress({ line1: "123 Main St", city: "Springfield", state: "IL", zip: "62701" })).toEqual({});
    const e = validateUsAddress({ line1: "", city: "", state: "", zip: "12" });
    expect(Object.keys(e).sort()).toEqual(["city", "line1", "state", "zip"]);
  });
  it("formats in the US style", () => {
    expect(formatUsAddress({ line1: "123 Main St", line2: "Apt 4B", city: "Springfield", state: "IL", zip: "627011234" }))
      .toEqual(["123 Main St, Apt 4B", "Springfield, IL 62701-1234"]);
  });
});

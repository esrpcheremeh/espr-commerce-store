import { describe, expect, it } from "vitest";
import { formatPhone, normaliseGhanaPhone, normalisePhone, normaliseUsPhone } from "./phone";

describe("phone", () => {
  it("normalises Ghana mobile numbers", () => {
    expect(normaliseGhanaPhone("024 123 4567")).toBe("+233241234567");
    expect(normaliseGhanaPhone("+233 24 123 4567")).toBe("+233241234567");
    expect(normaliseGhanaPhone("12345")).toBeNull();
  });
  it("normalises US numbers", () => {
    expect(normaliseUsPhone("(212) 555-0123")).toBe("+12125550123");
    expect(normaliseUsPhone("+1 212 555 0123")).toBe("+12125550123");
    expect(normaliseUsPhone("1-212-555-0123")).toBe("+12125550123");
  });
  it("rejects invalid US numbers", () => {
    expect(normaliseUsPhone("012 555 0123")).toBeNull(); // area code cannot start with 0
    expect(normaliseUsPhone("212 155 0123")).toBeNull(); // exchange cannot start with 1
    expect(normaliseUsPhone("555 0123")).toBeNull();
    expect(normaliseUsPhone("024 123 4567")).toBeNull();
  });
  it("normalises by market", () => {
    expect(normalisePhone("024 123 4567", "gh")).toBe("+233241234567");
    expect(normalisePhone("(212) 555-0123", "us")).toBe("+12125550123");
  });
  it("formats a stored number in its own country's style", () => {
    expect(formatPhone("+233241234567")).toBe("024 123 4567");
    expect(formatPhone("+12125550123")).toBe("(212) 555-0123");
    expect(formatPhone("+447700900123")).toBe("+447700900123");
  });
});

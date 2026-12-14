import { describe, expect, it } from "vitest";
import { formatPhone, formatUsPhoneInput, normaliseGhanaPhone, normalisePhone, normaliseUsPhone, usPhoneError, usPhoneProblem } from "./phone";

describe("phone", () => {
  it("normalises Ghana mobile numbers", () => {
    expect(normaliseGhanaPhone("024 123 4567")).toBe("+233241234567");
    expect(normaliseGhanaPhone("+233 24 123 4567")).toBe("+233241234567");
    expect(normaliseGhanaPhone("12345")).toBeNull();
  });
  it("normalises US numbers", () => {
    expect(normaliseUsPhone("(212) 555-1234")).toBe("+12125551234");
    expect(normaliseUsPhone("+1 212 555 1234")).toBe("+12125551234");
    expect(normaliseUsPhone("1-212-555-1234")).toBe("+12125551234");
    expect(normaliseUsPhone("415 867 5309")).toBe("+14158675309");
  });
  it("rejects invalid US numbers", () => {
    expect(normaliseUsPhone("012 555 0123")).toBeNull(); // area code cannot start with 0
    expect(normaliseUsPhone("212 155 0123")).toBeNull(); // exchange cannot start with 1
    expect(normaliseUsPhone("555 0123")).toBeNull();
    expect(normaliseUsPhone("024 123 4567")).toBeNull();
    expect(usPhoneProblem("212 555 0123")).toBe("reserved"); // 555-0100..0199 are fictional
    expect(usPhoneProblem("911 234 5678")).toBe("area"); // N11 service code
    expect(usPhoneProblem("292 234 5678")).toBe("area"); // middle digit 9 not in service
    expect(usPhoneProblem("555 234 5678")).toBe("area");
    expect(usPhoneProblem("212 411 5678")).toBe("exchange");
    expect(usPhoneProblem("212 555 1234")).toBeNull();
    expect(usPhoneError("212")).toBe("Enter a 10-digit US phone number");
    expect(usPhoneError("2125550150")).toMatch(/reserved/);
  });
  it("formats US numbers as they are typed", () => {
    expect(formatUsPhoneInput("2")).toBe("(2");
    expect(formatUsPhoneInput("2125")).toBe("(212) 5");
    expect(formatUsPhoneInput("2125551234")).toBe("(212) 555-1234");
    expect(formatUsPhoneInput("+1 (212) 555-1234")).toBe("(212) 555-1234");
    expect(formatUsPhoneInput("212555123456")).toBe("(212) 555-1234");
    expect(formatUsPhoneInput("")).toBe("");
  });
  it("normalises by market", () => {
    expect(normalisePhone("024 123 4567", "gh")).toBe("+233241234567");
    expect(normalisePhone("(212) 555-1234", "us")).toBe("+12125551234");
  });
  it("formats a stored number in its own country's style", () => {
    expect(formatPhone("+233241234567")).toBe("024 123 4567");
    expect(formatPhone("+12125550123")).toBe("(212) 555-0123");
    expect(formatPhone("+447700900123")).toBe("+447700900123");
  });
});

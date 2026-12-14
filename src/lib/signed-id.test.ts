import { describe, expect, it } from "vitest";
import { signedKey, verifySignedKey } from "./signed-id";

const secret = "s".repeat(32);

describe("signed link keys", () => {
  it("opens only the value, purpose and secret it was issued for", () => {
    const key = signedKey("receipt-link", "ES000123", secret);
    expect(key).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(verifySignedKey("receipt-link", "ES000123", key, secret)).toBe(true);
    expect(verifySignedKey("receipt-link", "ES000124", key, secret)).toBe(false);
    expect(verifySignedKey("order-link", "ES000123", key, secret)).toBe(false);
    expect(verifySignedKey("receipt-link", "ES000123", key, "t".repeat(32))).toBe(false);
    expect(verifySignedKey("receipt-link", "ES000123", key.slice(0, 21), secret)).toBe(false);
    expect(verifySignedKey("receipt-link", "ES000123", null, secret)).toBe(false);
    expect(verifySignedKey("receipt-link", "ES000123", key, undefined)).toBe(false);
  });
});

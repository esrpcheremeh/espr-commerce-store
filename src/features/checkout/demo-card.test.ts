import { describe, expect, it } from "vitest";
import { DEMO_CARD, defaultExpiry, formatCardNumber, formatExpiry, testCard, validateDemoCard } from "./demo-card";

const now = new Date("2026-12-14T12:00:00Z");

describe("demo card", () => {
  it("is filled with the 4242 test card, a future date and a CVC, and passes", () => {
    expect(DEMO_CARD.number).toBe("4242 4242 4242 4242");
    expect(defaultExpiry(now)).toBe("12 / 28");
    expect(validateDemoCard({ number: DEMO_CARD.number, expiry: defaultExpiry(now), cvc: DEMO_CARD.cvc }, now)).toEqual({});
    expect(testCard(DEMO_CARD.number)).toEqual({ brand: "Visa", outcome: "approved" });
  });
  it("refuses real card numbers and past dates", () => {
    expect(validateDemoCard({ number: "4111 1111 1111 1111", expiry: "12 / 28", cvc: "123" }, now).cardNumber).toMatch(/can't be accepted/);
    expect(validateDemoCard({ number: DEMO_CARD.number, expiry: "11 / 26", cvc: "123" }, now).cardExpiry).toBeDefined();
    expect(validateDemoCard({ number: "3782 822463 10005", expiry: "12 / 28", cvc: "123" }, now).cardCvc).toBe("Enter the 4-digit code");
  });
  it("knows the declined test card and formats as you type", () => {
    expect(testCard("4000 0000 0000 0002")?.outcome).toBe("declined");
    expect(formatCardNumber("4242424242424242")).toBe("4242 4242 4242 4242");
    expect(formatCardNumber("378282246310005")).toBe("3782 822463 10005");
    expect(formatExpiry("1228")).toBe("12 / 28");
  });
});

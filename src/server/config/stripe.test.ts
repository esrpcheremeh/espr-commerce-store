import { describe, expect, it } from "vitest";
import { stripeStatus } from "./stripe";

describe("Stripe configuration status", () => {
  it("reports missing keys and placeholders as missing", () => {
    expect(stripeStatus({})).toEqual({ secretKey: "missing", publishableKey: "missing", webhookSecret: "missing", ready: false });
    expect(stripeStatus({ STRIPE_SECRET_KEY: "sk_test_replace_me" }).secretKey).toBe("missing");
  });
  it("detects test and live mode and needs matching modes plus a webhook secret to be ready", () => {
    const test = { STRIPE_SECRET_KEY: "rk_test_abc", NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: "pk_test_abc", STRIPE_WEBHOOK_SECRET: "whsec_abc" };
    expect(stripeStatus(test)).toEqual({ secretKey: "test", publishableKey: "test", webhookSecret: "set", ready: true });
    expect(stripeStatus({ ...test, NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: "pk_live_abc" }).ready).toBe(false);
    expect(stripeStatus({ ...test, STRIPE_SECRET_KEY: "nonsense" }).secretKey).toBe("invalid");
  });
});

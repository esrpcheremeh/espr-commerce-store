import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/service", () => ({ createSupabaseServiceClient: () => null }));
const { applyPaymentIntent, startStripeCheckout, checkoutInput } = await import("./stripe-checkout");
type StripeCheckout = import("./stripe-checkout").StripeCheckout;

const input = checkoutInput.parse({
  checkoutKey: "1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed", name: "Pat Buyer", phone: "+12155550123",
  address: { line1: "1500 Market St", city: "Philadelphia", state: "PA", zip: "19102" },
  items: [{ variantId: "30000000-0000-4000-8000-0000000000f1", quantity: 2 }],
});

function ctx(rpc: Record<string, unknown>) {
  const calls: { fn: string; args: unknown }[] = [];
  const stripe = {
    paymentIntents: {
      create: vi.fn(async (params: { amount: number }) => ({ id: "pi_new123456", status: "requires_payment_method", client_secret: "pi_new123456_secret_x", amount: params.amount })),
      retrieve: vi.fn(),
    },
    refunds: { create: vi.fn(async () => ({ id: "re_123456789" })) },
  };
  const db = { rpc: vi.fn(async (fn: string, args: unknown) => { calls.push({ fn, args }); return { data: rpc[fn] ?? null, error: null }; }) };
  return { c: { stripe, db, testMode: true } as unknown as StripeCheckout, stripe, calls };
}

describe("startStripeCheckout", () => {
  beforeEach(() => vi.clearAllMocks());
  it("charges the database total, once per order, and links the PaymentIntent", async () => {
    const { c, stripe, calls } = ctx({ espr_place_stripe_order: [{ order_id: "o1", order_number: 42, status: "pending", total: 3197, currency: "USD", provider: "stripe", intent_id: null }] });
    const r = await startStripeCheckout(c, "u1", input);
    expect(r).toMatchObject({ status: "pay", orderId: "o1", orderNumber: "ES000042", amount: 3197, testMode: true });
    expect(stripe.paymentIntents.create).toHaveBeenCalledWith(expect.objectContaining({ amount: 3197, currency: "usd", metadata: { order_id: "o1", order_number: "ES000042" } }), { idempotencyKey: "pi:o1" });
    expect(calls.find((x) => x.fn === "espr_place_stripe_order")?.args).toMatchObject({ p_user_id: "u1", p_test_mode: true, p_address: { country: "US", region: "PA", postal_code: "19102" } });
    expect(calls.find((x) => x.fn === "espr_attach_stripe_intent")?.args).toEqual({ p_order_id: "o1", p_intent_id: "pi_new123456" });
  });
  it("does not take payment again for an order that is already paid", async () => {
    const { c, stripe } = ctx({ espr_place_stripe_order: [{ order_id: "o1", order_number: 42, status: "confirmed", total: 3197, currency: "USD", provider: "stripe", intent_id: "pi_old" }] });
    expect(await startStripeCheckout(c, "u1", input)).toEqual({ status: "paid", orderId: "o1", orderNumber: "ES000042" });
    expect(stripe.paymentIntents.create).not.toHaveBeenCalled();
  });
});

describe("applyPaymentIntent", () => {
  it("ignores payments that have not succeeded", async () => {
    const { c, calls } = ctx({});
    expect(await applyPaymentIntent(c, { id: "pi_1", status: "requires_action" } as never)).toBe("requires_action");
    expect(calls).toHaveLength(0);
  });
  it("refunds a payment that arrives after the order was cancelled", async () => {
    const { c, stripe, calls } = ctx({ espr_confirm_stripe_payment: "refund" });
    const r = await applyPaymentIntent(c, { id: "pi_1", status: "succeeded", amount: 3197, amount_received: 3197, currency: "usd", metadata: { order_id: "o1" } } as never);
    expect(r).toBe("refunded");
    expect(stripe.refunds.create).toHaveBeenCalledWith({ payment_intent: "pi_1", reason: "requested_by_customer" }, { idempotencyKey: "refund:o1" });
    expect(calls.at(-1)).toEqual({ fn: "espr_record_stripe_refund", args: { p_order_id: "o1", p_refund_id: "re_123456789" } });
  });
});

# ADR 0004: Stripe for US card payments

Date: 2026-12-11 | Status: accepted (owner decision: "set up the payment provider for US card payments (It is stripe)") | Scope: US market (Hug Choice LLC). Paystack (ADR 0001 §5) stays the provider for the archived Ghana market.

## Decision
- **Stripe** processes US card payments in USD, through **Stripe Checkout** (Stripe-hosted payment page). Card details never touch this application or the database (SYSTEM_DOCTRINE: provider-hosted payment flows, no card data).
- **Test mode first.** Live mode only after the owner's Stripe account is activated (business verification, EIN, payout bank account) and the owner approves going live.
- No paid add-ons without owner approval: Stripe Tax, Radar for Fraud Teams and Stripe Billing are not enabled. Standard per-transaction card fees apply; there is no monthly fee.

## Account and credentials (owner)
- The Stripe account belongs to Hug Choice LLC and is created by the owner at dashboard.stripe.com, with two-factor sign-in.
- **Server-only secrets, never in GitHub, chat or browser code:** `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`, stored in Vercel as Sensitive environment variables (test values on Preview first) and, for agent verification, in the ESPR cloud environment through the secure credential form (proxy-injected for `api.stripe.com`).
- **Public by design:** `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (pk_test_/pk_live_). Not needed by Stripe Checkout redirects, but kept for future embedded flows.
- Prefer a **restricted key** for the application, limited to Checkout Sessions, Payment Intents and Refunds (write) and Events (read).

## Integration plan (each step needs owner approval; database steps follow DATABASE_REGISTRY.md)
1. **Database batch** (ADR 0001 item 7, now for Stripe): stock reservation with expiry at checkout; payment event deduplication on Stripe event IDs (unique provider/event identity); real (non-simulated) order path alongside the existing simulated one; receipt numbers. Validated on disposable PostgreSQL and CI before any production apply.
2. **Server:** create a Checkout Session from server-validated prices, shipping (`usSmallItemShippingCents` plus `usTvShippingCents` per TV by delivery zone, `src/config/us-policies.ts`) and New York sales tax; idempotency key per checkout; webhook route verifying the `Stripe-Signature` header with `STRIPE_WEBHOOK_SECRET`, then confirming the order and payment in one transaction. Browser redirects never mark an order paid.
3. **Refunds and cancellations** through the Stripe Refunds API, recorded as linked refund transactions; never more than the settled amount; no implicit restock.
4. **Preview in test mode** with Stripe test cards, then owner approval to open US checkout (`databaseReady`) in production, first with test keys, then live keys.

## Open items
New York sales tax calculation (own rate table or paid Stripe Tax: owner decision), California e-waste fee on screens, fraud settings, statement descriptor ("HUG CHOICE"), dispute handling contact.

## Interim: test mode (owner 2026-12-11)
Until the store moves to its own domain and Stripe is connected, US orders run end to end in **test mode**: real order records, stock, shipping by zone, New York sales tax, tracking, cancellation and refunds, with a simulated card payment (`provider = 'simulated'`, `orders.is_simulated = true`). No card details are collected and no money moves; checkout and order pages say "test mode". Migration `20261211120000_us_test_mode_checkout.sql`. Before launch: connect Stripe (this ADR), replace the New York tax estimate with Stripe Tax or the accountant's rates, and clear test orders with the admin "remove starter data" action.


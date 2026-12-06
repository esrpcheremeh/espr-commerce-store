# ADR 0001 — Database reconciliation and commerce-integrity implementation plan

- Status: **Accepted in part** (owner, 2026-12-06: "approve and do as you recommend"); see §5. Applied to production so far: baseline recorded, `20261206120100`, `20261206120200` (2026-12-06). Sections 3–4 are not yet implemented.
- Scope: Supabase project `esrp` (production, empty of business data), `DATABASE_ARCHITECTURE.md` v1.2, `DATABASE_REGISTRY.md` v1.2.
- Principle: the constitution is not weakened to match the live database. The live schema is brought up to the contract by additive, reviewed migrations. Existing objects are reused and never renamed or dropped just to match naming in the documents (e.g. `stock_quantity` stays the on-hand counter, `price_pesewas` stays the price column).

## 1. Starting point (verified 2026-12-06)
- 15 tables, 15 `security_invoker` views, 3 `private` functions, signup trigger, `ensure_rls` event trigger. RLS on every table; customer writes limited by column grants.
- No migration history. Baseline migration `20261206120000` reproduces the live catalog exactly (validated, see `docs/handoffs/2026-12-06-database-audit.md`).
- Applied to production 2026-12-06 (owner-approved): `20261206120100` (restrict `rls_auto_enable` execute), `20261206120200` (inventory adjustment RPC); baseline recorded in migration history.

## 2. Runtime decision
One authoritative mutation path per operation, implemented as **Postgres functions in `private`**, called from **Next.js server code on Vercel** (server actions / route handlers in `src/features/*/server`). No Supabase Edge Functions are proposed: Vercel route handlers already cover the payment webhook, and a second runtime would create competing paths (forbidden by FOLDER_STRUCTURE.md). Public RPC entry points are thin `SECURITY INVOKER` wrappers in `public`; the definer functions enforce actor, role, state and idempotency themselves.

Callers and identity:
| Operation | Caller credential | Actor recorded |
|---|---|---|
| Checkout, cancel own pending order | customer's own session JWT | `auth.uid()` |
| Stock adjustments, fulfillment, refunds, cancellations by staff | staff member's own session JWT | `auth.uid()` + role check |
| Payment webhook | server-only secret key, after provider signature verification | `system:<provider>` + provider event id |
| Reservation expiry | `pg_cron` job inside the database | `system:expiry` |

The secret/service key is used **only** by the webhook handler, and only to call the payment-recording function. It is never used for staff or customer operations.

## 3. Workstreams

### 3.1 Atomic checkout and order creation
- Reuse: `carts`, `cart_items`, `orders`, `order_items`, `order_events`, `inventory_movements`, `store_settings`.
- Add `private.espr_place_order(p_checkout_key text, p_address_id uuid, p_request_fingerprint text) returns uuid` (+ `public.place_order` invoker wrapper). In one transaction it:
  1. Loads the caller's active cart; rejects an empty cart.
  2. Locks the cart's variants `FOR UPDATE` **ordered by id** (deterministic, no deadlocks).
  3. Re-reads prices, active flags and availability from the database — client totals are never trusted.
  4. Computes subtotal, delivery fee (from `store_settings`), discount (0 until promotions are approved), tax, total.
  5. Inserts `orders` (address snapshot from `customer_addresses`, copied, never referenced) and `order_items` snapshots.
  6. Reserves stock (§3.2), marks the cart `converted`, writes `order_events` (`order_placed`).
- Idempotency: replace global `UNIQUE (checkout_key)` with `UNIQUE (user_id, checkout_key)`; add `orders.request_fingerprint`. Replaying the same key + fingerprint returns the existing order; same key + different fingerprint raises.

### 3.2 Stock reservation and expiry
- Add `product_variants.reserved_quantity integer not null default 0`, `CHECK (reserved_quantity >= 0 AND reserved_quantity <= stock_quantity)`.
- Add `inventory_movements.reserved_delta integer not null default 0` and `order_id uuid references orders`; extend `movement_type` with `reservation`, `reservation_release`, `fulfillment`. Ledger stays append-only (no UPDATE/DELETE grants; add a trigger rejecting UPDATE/DELETE even for the owner).
- Add `orders.reservation_status` (`none|held|released|converted|exception`) and `orders.reservation_expires_at`.
- Transitions: checkout `reserved += qty` (status `held`); expiry/cancel `reserved -= qty` once (`released`); fulfillment `stock -= qty, reserved -= qty` once (`converted`). Each writes one ledger row per variant with the order id, guarded by the unique idempotency key `order:<id>:<transition>:<variant>`.
- Expiry: `private.espr_release_expired_reservations()` run every minute by **pg_cron** (free extension, inside the database). Vercel Cron on Hobby only runs daily, which is too coarse. Enabling `pg_cron` needs approval.
- `v_product_availability` and `v_low_stock` switch to `stock_quantity - reserved_quantity`.

### 3.3 Payment and order lifecycle separation
- Keep `orders.status` as the **order** state; narrow it to `pending|confirmed|completed|cancelled`.
- Add `orders.payment_status` (`unpaid|pending|paid|partially_refunded|refunded|failed|exception`) and `orders.fulfillment_status` (`unfulfilled|processing|shipped|delivered|returned`). Existing values `processing/shipped/delivered` move to fulfillment (no data exists, so no backfill is needed).
- `private.espr_transition_order(...)` holds the only legal-transition table and writes `order_events` with `previous_state`/`new_state`/`event_kind`/actor. Direct status writes stay impossible (no column grants).

### 3.4 Payment webhook verification and duplicate prevention
- Route `src/app/api/webhooks/payments/[provider]/route.ts`: verify the provider signature over the raw body with the server-only webhook secret, then confirm amount, currency (GHS) and reference with the provider's verify API before touching the database.
- `private.espr_record_payment(p_provider, p_provider_event_id, p_reference, p_amount_pesewas, p_currency, p_status, p_payload_redacted)`: `EXECUTE` granted to `service_role` only (a system actor has no user session). It locks the transaction and order rows, checks the legal transition, updates `payment_transactions` + `orders.payment_status`, converts or flags the reservation, and writes `order_events`.
- Dedup: add `order_events.provider`, `order_events.provider_event_id` with `UNIQUE (provider, provider_event_id) WHERE provider_event_id IS NOT NULL`; existing `UNIQUE (provider, provider_reference)` on `payment_transactions` stays.
- Late payment after reservation expiry: record the payment, set `payment_status = exception`, never silently re-reserve; staff resolve (fulfil if stock allows, or refund).
- `payment_events` table (registry candidate) is **deferred** until the provider is chosen: needed only if the provider requires replay of unmatched events.

### 3.5 Receipt integrity
- Add `orders.receipt_number bigint unique` (own sequence) and `orders.receipt_issued_at`, assigned exactly once when `payment_status` first becomes `paid`.
- Immutability trigger: `order_items` rows and order money/address snapshot columns cannot change after insert; receipt fields cannot change after issue.
- `v_order_receipt` exposes only issued receipts. A separate `receipts` table is deferred unless credit notes or multiple documents per order are required (decision pending).

### 3.6 Cancellation and refunds
- `private.espr_cancel_order`: customers may cancel only `pending` + unpaid orders; staff may cancel others. Releases a held reservation once.
- `private.espr_create_refund`: staff only; inserts a `refund` row linked by `parent_transaction_id`; locks the parent and rejects when total refunds would exceed the settled amount; updates `payment_status`. Refunds **never restock**; returned goods are restocked by an explicit `return` movement.

### 3.7 Inventory reconciliation
- Rule: every change to `stock_quantity`/`reserved_quantity` goes through a private function that writes the ledger in the same transaction. Initial stock is entered as `restock` movements, not direct edits.
- `v_inventory_summary` reports, per variant, `stock_quantity - sum(quantity_delta)` and `reserved_quantity - sum(reserved_delta)`; any non-zero row is a reconciliation exception. A daily check can surface it in the admin overview.
- Note: `service_role` currently has full table rights (Supabase default). Server code must not write these tables directly; this is enforced by code review until a narrower DB role is justified.

### 3.8 Authentication security (Supabase Auth configuration; production change, needs approval)
- Set `site_url` and the redirect allow-list to the real domains once known (currently `http://localhost:3000` and empty).
- Minimum password length 10 with mixed character requirements; keep email confirmation on.
- CAPTCHA (Cloudflare Turnstile, free tier) on sign-up, sign-in and password reset.
- Staff: require TOTP MFA; `private.espr_is_admin()` additionally requires `aal2` in the JWT. Leaked-password protection is a paid-plan feature: not enabled.
- `user_roles`: add `status` (`active|revoked`), `granted_by`, `revoked_at`; role checks consider only active rows; grants and revocations go through a private function (owner only) and are audited (§3.11).

### 3.9 Product and category image storage
- One public-read bucket `catalog-images`, 5 MB limit, `image/jpeg|png|webp|avif`. Paths `products/<product_id>/<uuid>.<ext>` and `categories/<category_id>/<uuid>.<ext>`; insert/update/delete policies require `private.espr_is_admin()`.
- Add `product_images.variant_id` (nullable) with a composite FK `(product_id, variant_id) → product_variants(product_id, id)` (needs `UNIQUE (product_id, id)` on variants) so an image can only point to a variant of the same product.
- No private bucket until PDF receipts are approved.

### 3.10 Indexes and overlapping RLS policies
- Add indexes on `inventory_movements(performed_by)` and `order_events(performed_by)` (advisor: unindexed FKs). "Unused index" advisories are expected in an empty database; keep those indexes.
- Merge the admin and owner/public `SELECT` policies into one policy per table on the 9 flagged tables (`... USING ((SELECT private.espr_is_admin()) OR <own/public predicate>)`). Same access, fewer policy evaluations.
- Revoke `USAGE` on `orders_order_number_seq` from `anon`/`authenticated` (identity sequence; never used by clients).
- Hardening: `ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES/SEQUENCES/FUNCTIONS FROM anon, authenticated` so new objects are not exposed until a migration grants them explicitly (currently Supabase's default grants everything).

### 3.11 Security/admin audit (constitution requirement before production)
- `order_events` and `inventory_movements` cover orders and stock only. Role grants/revocations, price changes and settings changes have no audit trail.
- Proposed new table `audit_events` (append-only: actor, action, entity, entity_id, before/after redacted JSON, created_at; no client grants). Justification: no existing table can hold these without overloading order or inventory semantics. **Requires approval** as a new business table.

## 4. Migration sequence (each reviewed and approved separately; tested on an isolated database first)
| # | Migration | Depends on | New objects |
|---|---|---|---|
| 0 | `20261206120000_baseline_live_schema` — record as applied only | owner approval | none |
| 1 | `…_restrict_rls_auto_enable_execute` (drafted) | 0 | none |
| 2 | `…_inventory_adjustment_rpc` (drafted) | 0 | `public.adjust_inventory` wrapper |
| 3 | hygiene: performed_by indexes, merged policies, sequence revoke, default-privilege hardening | 0 | 2 indexes |
| 4 | `user_roles` status/granted_by + `audit_events` + role management function; MFA requirement for staff | 0, approval of `audit_events` | 1 table, 1–2 functions |
| 5 | lifecycle columns + transition function | 0 | 1 function |
| 6 | reservation columns, ledger extension, checkout function, expiry job (`pg_cron`) | 5 | 3 functions, 1 cron job |
| 7 | payment recording + event dedup + receipts + immutability triggers | 5, 6, provider choice | 2 functions, 2 triggers, 1 sequence |
| 8 | cancellation and refund functions | 6, 7 | 2 functions |
| 9 | storage bucket and policies; image variant FK | 0 | 1 bucket |
| 10 | view updates (availability, low stock, reconciliation, receipts) | 6, 7 | none |

Every step: update DATABASE_REGISTRY.md in the same PR, add `supabase/tests` RLS/transaction tests (anonymous, two unrelated customers, admin, revoked staff, concurrent checkout, duplicate webhook, expiry, late payment, refund limit, reconciliation), run advisors, then apply to production only with approval.

## 5. Owner decisions
1. Payment provider (decides webhook format and whether `payment_events` is needed). **Approved 2026-12-06: Paystack** (operates in Ghana: cards, mobile money, bank). Webhook verification uses the `x-paystack-signature` HMAC-SHA512 header and server-side transaction verification; amounts in pesewas match `price_pesewas`.
2. `audit_events` as a new table. **Approved 2026-12-06** (as proposed).
3. `pg_cron` for reservation expiry, 30-minute reservation window. **Approved 2026-12-06** (as proposed; `pg_cron` is included in the free plan).
4. Receipts: number on the order. **Approved 2026-12-06** (as proposed); a separate `receipts` table only if credit notes or multiple documents are needed later.
5. Production domains for Auth redirects; CAPTCHA provider. **Deferred** (owner, 2026-12-06): no domain bought yet; Vercel's free `*.vercel.app` domain is used until then. CAPTCHA provider still open.

Approval of a decision is approval to write the migration on a branch and validate it in CI. Applying any migration to production still needs the owner's explicit go-ahead in the session that applies it.

# DATABASE_REGISTRY — authoritative object change control v1.2
Status: approved lean direction; all objects below are planned, not verified live. DATABASE_ARCHITECTURE.md owns logical contracts. Migration files own executable definitions. The live database owns actual business records. Reconcile all three before changing anything.

## Table register
- `profiles` — planned
- `user_roles` — planned
- `customer_addresses` — planned
- `categories` — planned
- `products` — planned
- `product_variants` — planned
- `product_images` — planned (live table exists; read-only by the storefront gallery through its public-read RLS policy since 2026-12-07)
- `inventory_movements` — planned
- `carts` — planned
- `cart_items` — planned
- `orders` — planned
- `order_items` — planned
- `payment_transactions` — planned
- `order_events` — planned
- `store_settings` — planned
- `marketing_contacts` — **approved addition** (owner 2026-12-07, "approve reminders table + free version"): WhatsApp deals and checkout-reminder consent (phone, optional name, source, consent/unsubscribe dates, cart item names and quantities). No existing table holds marketing consent. RLS: admins read and may set only `last_contacted_at`, `unsubscribed_at`, `updated_at`; no direct customer access; writes only via `save_marketing_consent`. Migration 20261207120000; tests T50–T57. Live (applied 2026-12-07)
- `product_reviews` — **approved addition** (owner 2026-12-11, "Yes, add and apply"; "Signed-in, publish at once"): customer product reviews (rating 1–5, title, text, display name), one per signed-in customer per product, published at once. No existing table holds reviews. `verified_purchase` (delivered, non-simulated order containing the product) and `is_hidden` are set by the database trigger `espr_product_review_guard` and admins only. RLS: anyone reads visible reviews (visitors without reviewer ids); customers read, insert, edit and delete their own (not guest sessions, published products only, cannot unhide); admins read all, hide/show and delete, cannot change the customer's words. Migration 20261211140000; tests T90–T100. Status: see "Executable objects".
- **Review request columns** (owner 2026-12-11, "Yes, add and apply"; sender "Store Gmail for now"): `orders.review_requested_at` (one post-delivery review request per order) and `profiles.review_emails_opt_out_at` (unsubscribe). No new table; no customer or admin write grants. Migration 20261211150000; tests T110–T117. Live (applied 2026-12-11).
- **Currency checks** (owner 2026-12-08, "Approve USD database change"): `product_variants`, `orders` and `payment_transactions` accept `currency IN ('GHS','USD')` (was GHS only). No new table or column; `*_pesewas` columns hold minor units (cents for USD). Migration 20261208120000; tests T60–T62. Live (applied 2026-12-08). Data, same approval: US categories and 53 products (380 variants, opening stock recorded in `inventory_movements`) loaded; Ghana categories hidden; the 20 starter products archived (`docs/catalog/`).

## Reference view register
| Name | Purpose / access | Status |
|---|---|---|
| `v_product_catalog` | published catalog safe fields | Planned |
| `v_product_availability` | on_hand minus reserved, safe public availability | Planned |
| `v_low_stock` | available stock versus reorder threshold; staff | Planned |
| `v_inventory_summary` | stock and movement reconciliation; staff | Planned |
| `v_daily_sales` | verified settled payments less refunds by Accra day; finance | Planned |
| `v_monthly_sales` | same metric by month; finance | Planned |
| `v_top_selling_products` | paid order quantities with returns/refunds treatment documented; staff | Planned |
| `v_sales_by_category` | historical category attribution policy required; staff | Planned |
| `v_customer_history` | own orders; authorized support | Planned |
| `v_order_tracking` | own order and safe event timeline | Planned |
| `v_payment_summary` | safe customer status or restricted finance projection | Planned |
| `v_order_receipt` | own immutable issued receipt data | Planned |
| `v_business_overview` | authorized aggregates, no duplicated totals | Planned |
| `v_customer_insights` | restricted minimized customer aggregates; future | Planned |
| `v_ai_sales_metrics` | restricted aggregate inputs; future | Planned |

## Functions, triggers, indexes and policies
No executable objects approved by name yet. Register each object when its migration is reviewed: schema-qualified name, kind, owner module, purpose, dependencies, columns/signature, access roles/grants, RLS predicate or security mode, migration ID, tests, lifecycle status. Indexes must justify query or constraint; triggers must not duplicate service mutations. One authoritative mutation path per operation. Prefer invoker routines; never use definer as a permission workaround. Views are not a substitute for durable events, reservations or audit evidence.

## Expansion protocol
Before adding an object, inspect actual schema and this registry, search existing tables/views/functions and explain why reuse is insufficient. Document proposed contract, data integrity, access, indexes, migration, compatibility, rollback/forward fix and tests. Obtain approval for new business tables, security changes and production changes. Update registry and architecture in same PR. Do not create placeholder future modules. Candidate extensions: stock_reservations, payment_events, audit_events, receipts, shipments, inventory_locations/balances, promotions, expenses, multi-category mapping, only when justified. POS and wholesale reuse existing commerce records where semantics fit. AI uses approved views first. Security and accounting requirements override table-count targets.

## Live inventory observation — 2026-12-06 (read-only audit)
Evidence: `docs/handoffs/2026-12-06-database-audit.md`. Environment: Supabase project `esrp` (Ireland). All objects below exist live but were applied without versioned migrations. Baseline migration `20261206120000_baseline_live_schema` reproduces them exactly (validated in isolation); it was **recorded as applied** in production migration history on 2026-12-06 (owner-approved; never executed in production; live catalog re-checked with 0 differences immediately before recording).
- All 15 registered tables and all 15 registered views exist (views `security_invoker=true`). Table contracts differ from DATABASE_ARCHITECTURE.md in places; see ADR 0001.

### Executable objects
| Object | Kind | Security mode | Execute grants | Migration | Status |
|---|---|---|---|---|---|
| `private.espr_is_admin()` | function | INVOKER, `search_path=''` | authenticated | 20261206120000 | Live, baseline drafted |
| `private.espr_handle_new_user()` | trigger function | DEFINER, `search_path=''` | owner only | 20261206120000 | Live, baseline drafted (owner-approved definer exception) |
| `auth.users` → `espr_on_auth_user_created` | trigger | — | — | 20261206120000 | Live, baseline drafted |
| `private.espr_adjust_inventory(uuid,text,integer,text,text)` | function | DEFINER, `search_path=''` | owner, authenticated (role checked inside) | 20261206120000, 20261206120200 | Live; caller path applied 2026-12-06 |
| `public.adjust_inventory(uuid,text,integer,text,text)` | RPC wrapper | INVOKER, `search_path=''` | authenticated | 20261206120200 | Live (applied 2026-12-06) |
| `private.espr_place_order` / `public.place_order(text,jsonb,jsonb,text)` | checkout; US branch (USD, card only, simulated payment, shipping + New York tax) and same-currency item check added in 20261211120000 | DEFINER / INVOKER wrapper, `search_path=''` | authenticated (incl. guest sessions) | 20261206180000, 20261211120000 | Live (applied 2026-12-06; US branch applied 2026-12-11 on owner approval) |
| `private.espr_progress_orders` / `public.progress_my_orders()` | simulated fulfilment clock (own orders; admins all) | DEFINER / INVOKER | authenticated | 20261206180000 | Live |
| `private.espr_cancel_order` / `public.cancel_my_order(uuid)` | cancel + restock + refund/void; refund recorded in the payment's currency (20261211120000) | DEFINER / INVOKER | authenticated (owner or admin checked) | 20261206180000, 20261211120000 | Live (currency fix applied 2026-12-11 on owner approval) |
| `private.espr_remove_starter_data` / `public.remove_starter_data()` | removes starter catalogue + simulated orders | DEFINER / INVOKER | authenticated (admin checked) | 20261206180000 | Live |
| `private.espr_delivery_fee(text,double precision,double precision)` | delivery fee by distance from Osu, Accra (mirrors `src/config/delivery.ts`); replaces `(text,bigint)` zone/free-delivery version | IMMUTABLE | none | 20261207090000 | Live (applied 2026-12-07 on owner approval) |
| `private.espr_quote_order` / `public.quote_order(jsonb,jsonb)` | US checkout summary: subtotal, shipping and New York sales tax for published USD items; stores nothing | DEFINER / INVOKER wrapper, `search_path=''` | authenticated (incl. guest sessions) | 20261211120000 | Live (applied 2026-12-11 on owner approval) |
| `private.espr_order_lines(jsonb)`, `private.espr_us_address(jsonb)`, `private.espr_us_tv_shipping(text,integer)`, `private.espr_ny_tax_rate(text)`, `private.espr_us_charges(jsonb,text,text)` | checkout helpers: item checks; US address/phone checks; TV shipping by zone (mirrors `US_TV_SHIPPING_ZONES`); New York tax estimate by ZIP area (test mode); US charges | IMMUTABLE / STABLE, `search_path=''` | none | 20261211120000 | Live (applied 2026-12-11 on owner approval) |
| `private.espr_save_marketing_consent` / `public.save_marketing_consent(text,text,text,jsonb,boolean)` | save or withdraw WhatsApp consent; normalises Ghana numbers; max 3 numbers per session; cart kept as names and quantities | DEFINER / INVOKER wrapper, `search_path=''` | authenticated (incl. guest sessions) | 20261207120000 | Live (applied 2026-12-07 on owner approval) |
| `private.espr_require_product_photo()` / trigger `espr_products_require_photo`; `private.espr_keep_product_photo()` / constraint trigger `espr_product_images_keep_one` (deferred); `products.status` default `draft` | no publication without a photo; published products keep one | INVOKER, `search_path=''` | none | 20261211130000 | Live (applied 2026-12-11; existing products kept published by owner decision) |
| `private.espr_product_review_guard()` / trigger `espr_product_review_guard` on `product_reviews`; view `public.v_product_ratings` (security_invoker: visible reviews per product, count and average) | trigger function / view | INVOKER, `search_path=''` | authenticated (trigger only); view SELECT anon, authenticated | 20261211140000 | Live (applied 2026-12-11) |
| `public.espr_review_requests_due(interval, interval, integer)`, `public.espr_claim_review_request(uuid)`, `public.espr_release_review_request(uuid)`, `public.espr_opt_out_review_emails(uuid)` (review request email job: due list with customer email and unreviewed products; claim once; release after a failed send; unsubscribe) | functions | DEFINER, `search_path=''` | service_role only (server job via `SUPABASE_SECRET_KEY`) | 20261211150000 | Live (applied 2026-12-11) |
| `public.espr_place_stripe_order(uuid, text, jsonb, jsonb, boolean)`, `public.espr_attach_stripe_intent(uuid, text)`, `public.espr_confirm_stripe_payment(text, bigint, text)`, `public.espr_record_stripe_refund(uuid, text)`, `public.espr_cancel_paid_order(uuid, uuid, text)`, `public.espr_expire_unpaid_orders(interval)` (Stripe card payments: pending order for a verified customer, one PaymentIntent per order, confirm only for the exact total and currency, refunds recorded once, unpaid orders cancelled after a day); internal `private.espr_create_order` (shared checkout body) and `private.espr_restock_order`; `private.espr_place_order`, `private.espr_cancel_order` (card payments refunded only through the server) and `private.espr_progress_orders` (test-order shipment timeline with tracking number) replaced | functions | DEFINER, `search_path=''` | public routines: service_role only (store server via `SUPABASE_SECRET_KEY`); private helpers: none | 20261214120000 | Live (applied 2026-12-14) |
| `private.espr_us_address(jsonb)` replaced: keeps the customer's email (optional, lowercased, shape and length checked) with the US delivery address in `orders.delivery_address`; no new table or column; same RLS (customer and staff only) | function | IMMUTABLE, `search_path=''` | none | 20261215090000 | Live (applied 2026-12-14 on owner approval: "Yes apply the email migration"); tests T130–T134 |
| Publication `supabase_realtime` gains `orders`, `order_events`, `payment_transactions`, `product_variants` (live order pages and admin; Instant Updates doctrine, constitution section 13); no new table, column, function or grant; Realtime sends only rows the subscriber's existing RLS SELECT policies allow | publication | RLS on all four (checked by T142) | none | 20261215100000 | Live (applied 2026-12-14 on owner approval: "For the above questions do as you recommend"); tests T140–T142 |
| `orders.recycling_fee_pesewas` (California e-waste fee, cents; generated `total_pesewas` now adds it); `private.espr_has_tv(jsonb)`, `private.espr_is_po_box(text)`, `private.espr_largest_tv_inches(jsonb)` (delivery estimate), `private.espr_us_recycling_fee(jsonb,text)` (CDTFA rates: $4 under 15", $5 15" to under 35", $6 35" or larger, per TV shipped to California); `private.espr_quote_order` (returns `recyclingFee` and `tvInches`; refuses TVs to PO boxes) and `private.espr_create_order` (stores the fee; same PO-box refusal) replaced; view `public.v_order_receipt` gains `recycling_fee_pesewas` (still security_invoker) | column / functions / view | helpers STABLE/IMMUTABLE, `search_path=''`; replaced functions keep their modes | helpers: none | 20261215110000 | Live 2026-12-14 (owner approval 2026-12-14: "Yes, start Phase 1 as you recommend"); applied after CI validation; tests T150–T157; battery-embedded fee not implemented (accountant to decide) |
| `products.is_starter`, `orders.is_simulated` columns; policy `payment_transactions_read_own` | columns / RLS | — | — | 20261206180000 | Live |
| `public.rls_auto_enable()` / event trigger `ensure_rls` | event trigger function | DEFINER, `search_path=pg_catalog` | owner only (applied 2026-12-06) | 20261206120000, 20261206120100 | Live; event trigger unchanged |
| `public.admin_fulfil_order(uuid, text, text)`, `public.admin_refund_order(uuid, text, boolean)`, `public.admin_note_order(uuid, text)` and their `private.espr_admin_*` bodies: staff move paid orders forward only (being prepared, shipped with tracking number, delivered; skipped steps recorded), refund shipped or delivered orders once (reason kept internal, optional restock as `return` movements; Stripe payments refused here) and add internal timeline notes | functions | public wrappers INVOKER; private bodies DEFINER, `search_path=''`, owner/admin role checked inside | authenticated (role checked) | 20261218120000 | Live (applied 2026-12-18 on the owner's explicit approval of the command; recorded in history); tests T160–T164 |
| Storage bucket `product-photos` (public read by URL, 5 MB, JPEG/PNG/WebP) and policies `espr_product_photos_admin_insert/update/delete/read` on `storage.objects` (owner/admin only); photo URLs stored in the existing `product_images.storage_path` | storage bucket / RLS | `private.espr_is_admin()` | upload/replace/delete: owner/admin | 20261218130000 | Live (applied 2026-12-19 on the owner's explicit approval of the command; recorded in history); tests T170–T172; CI stub adds minimal `storage` tables |
| `marketing_contacts.email` (lowercased, unique; phone now optional, one of the two required), source `newsletter`; `public.save_email_consent(text, text, text, jsonb, boolean)` with private body `private.espr_save_email_consent` (caller signs an email up or withdraws it; same abuse guard and cart summary rules as WhatsApp); `public.espr_unsubscribe_marketing(uuid)` (signed unsubscribe links) | column / constraints / functions | wrapper INVOKER, bodies DEFINER, `search_path=''` | save: authenticated (guest sessions included); unsubscribe: service_role only | 20261219120000 | Live (applied 2026-12-19 on the owner's explicit approval of the command; recorded in history); tests T180–T187 |
| Admin team: `public.admin_team()`, `public.set_admin_role(text, text)`, `public.remove_admin(uuid)` with private bodies `private.espr_admin_team`, `private.espr_set_admin_role`, `private.espr_remove_admin` and helper `private.espr_is_owner()`; roles stay in `public.user_roles` (`owner` = super admin, `admin` = admin); the last super admin can never be removed or downgraded; no new table | functions | wrappers INVOKER, bodies DEFINER, `search_path=''` | super admins (`owner`) only | 20261219130000 | Live (applied 2026-12-19 on the owner's approval; recorded in history); tests T190–T196 |
| Admin invite links: table `public.admin_invites` (one-time link per email and role; only a SHA-256 hash of the link secret is stored; 7-day expiry; withdrawn when replaced or by a super admin; RLS on, no policies, no direct grants) and `public.create_admin_invite(text, text)`, `public.admin_invites_open()`, `public.revoke_admin_invite(uuid)`, `public.admin_invite_info(text)`, `public.accept_admin_invite(text)` with private bodies `private.espr_create_admin_invite`, `private.espr_admin_invites`, `private.espr_revoke_admin_invite`, `private.espr_admin_invite_info`, `private.espr_accept_admin_invite` and helper `private.espr_invite_hash`. Why a table: a link must be verifiable later without storing a usable secret, and `user_roles` needs an existing account. Accepting requires the signed-in account's confirmed email to equal the invited email; a super admin is never downgraded; at most 50 invites a day | table + functions | wrappers INVOKER, bodies DEFINER, `search_path=''` | create, list, withdraw: super admins; info and accept: signed-in accounts holding the link | 20261219140000 | Live (applied 2026-12-19 on the owner's approval; recorded in history); tests T200–T209 |

## Application consumers (Phase 1, ADR 0002)
Read-only, publishable key + user session (RLS applies): `v_product_catalog`, `categories` (storefront); `v_customer_history`, `v_order_receipt`, `v_order_tracking`, `profiles`, `customer_addresses`, `user_roles` own rows (customer account); `v_business_overview`, `v_daily_sales`, `v_monthly_sales`, `v_top_selling_products`, `v_sales_by_category`, `v_customer_insights`, `products`, `product_variants`, `categories`, `orders`, `order_items`, `order_events`, `payment_transactions`, `inventory_movements`, `profiles`, `store_settings` (admin). Writes only through RPCs: `place_order`, `progress_my_orders`, `cancel_my_order` (storefront, guest sessions via anonymous sign-in) and `remove_starter_data` (admin); `public.adjust_inventory` is not called yet. Generated types: `src/lib/supabase/database.types.ts`.

## Capability status
Definitions: **Implemented** = exists live; **Verified** = live and covered by recorded tests against a named environment; **Proposed** = migration drafted and validated in isolation, not applied; **Planned** = designed in ADR 0001, no migration yet; **Pending** = needs an owner decision first.

| Capability | Status | Reference |
|---|---|---|
| Catalog read for anonymous users (active products/categories/variants only) | Implemented (isolated smoke test passed; not verified in production) | baseline |
| Customer-owned profiles, addresses, carts, orders via RLS | Implemented (isolated smoke test passed) | baseline |
| Signup creates profile + `customer` role | Implemented (isolated smoke test passed) | baseline |
| Manual stock adjustment with actor, role check, idempotency, ledger | Implemented (function + `public.adjust_inventory` entry point, applied 2026-12-06; isolated tests passed) | 20261206120200 |
| Restrict `rls_auto_enable` execution | Implemented (applied 2026-12-06; security advisor: 0 findings) | 20261206120100 |
| Migration history / baseline | Implemented (`supabase_migrations.schema_migrations`: 20261206120000 recorded, 20261206120100, 20261206120200 and 20261206180000 applied 2026-12-06; 20261207090000 and 20261207120000 applied 2026-12-07; 20261208120000 applied 2026-12-08; 20261211120000 and 20261211130000 applied 2026-12-11) | 20261206120000 |
| Atomic checkout and order creation (DB-priced, idempotent, stock-locked; payments simulated until Paystack) | Implemented (applied 2026-12-06; isolated tests T20–T36 passed; rolled-back production smoke test passed) | 20261206180000 |
| Starter catalogue (20 products, 5 categories) + admin removal | Implemented (seeded 2026-12-06, owner-approved) | 20261206180000 |
| Stock reservation and expiry | Planned (needs `pg_cron` approval) | §3.2 |
| Order / payment / fulfillment state separation | Planned | §3.3 |
| Payment webhook verification and dedup | Pending (provider choice) | §3.4 |
| Receipt integrity | Planned (receipts-table decision pending) | §3.5 |
| Cancellation and refunds | Planned | §3.6 |
| Inventory reconciliation | Planned | §3.7 |
| Auth hardening (redirects, password policy, CAPTCHA, staff MFA, role revocation) | Planned (production config change) | §3.8 |
| Catalog image storage | Planned | §3.9 |
| Missing FK indexes, merged policies, default-privilege hardening | Planned | §3.10 |
| Security/admin audit trail (`audit_events`) | Pending (new table approval) | §3.11 |

## Lifecycle
Planned → migration reviewed → isolated tests passed → applied to named environment → verified. Record evidence and date; never infer deployment from documentation. Live inventory was observed on 2026-12-06 (see above); no object has reached Verified yet.

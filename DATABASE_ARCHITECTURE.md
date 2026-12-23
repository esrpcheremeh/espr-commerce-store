# ESPR database architecture — lean baseline v1.2
Approved direction: 15 initial business tables, not a hard quota. This supersedes the earlier proposed table list; no live schema is certified. Ghana only, GHS integer pesewas (bigint), UTC timestamptz, Africa/Accra business dates. Supabase Auth owns identities. UUID primary keys, explicit foreign keys, nullability, unique constraints and indexed access paths. All schema changes require versioned migrations and verification.

## Canonical table contracts
| Table | Ownership and minimum logical fields |
|---|---|
| profiles | auth user ID, display name, contact details; no authorization fields editable by customer |
| user_roles | user ID, role, active/revoked status, granted_by, timestamps; unique user/role; controlled role vocabulary |
| customer_addresses | owner ID, recipient, phone, Ghana region/city/address, optional digital address |
| categories | parent category FK, name, slug, publication status; prevent cycles |
| products | category FK, name, slug, description, brand text, publication status, archived_at |
| product_variants | product FK, unique SKU, attributes, price_minor, optional cost_minor, on_hand, reserved, reorder_threshold; nonnegative and reserved <= on_hand |
| product_images | product FK, optional variant FK, storage path, alt text, sort order; validate variant belongs to product |
| inventory_movements | variant FK, optional order FK, actor, signed on-hand and reserved deltas, reason, unique operation key, timestamp; append-only |
| carts | owner ID, status, timestamps; one active cart per customer; guest persistence requires approved secure token design |
| cart_items | cart FK, variant FK, positive quantity; unique cart/variant |
| orders | customer FK, unique order number and checkout idempotency key, separate order/payment/fulfillment states, immutable address and money snapshots, reservation state and expiry, tracking reference, receipt number and issued timestamp |
| order_items | order FK, variant FK, immutable SKU/name/price/quantity/tax/discount snapshots, optional cost snapshot; positive quantity |
| payment_transactions | order FK, kind (payment/refund), parent transaction FK for refunds, provider, provider reference, amount_minor, currency, status, idempotency key, timestamps; no card data |
| order_events | order FK, event kind, previous/new state, actor, provider event identifier where applicable, timestamp, redacted metadata; append-only |
| store_settings | typed or validated configuration keys, values and revision; no credentials; public settings only through safe projection |

## Integrity and scope boundaries
Single stock location, single category per product and single shipment per order initially; multiple locations, categories or split shipments require reviewed extensions. Stock counters are the operational balance; movement ledger is the reconciliation history. All stock mutations lock variants in deterministic order and update counters and ledger atomically. Reserve at checkout, release once on expiry/cancellation, convert reservation into stock deduction once at approved fulfillment transition. Order-level reservation state plus immutable order items define reservation quantities; no partial reservation or split fulfillment initially. Late payment after expiry enters explicit exception handling. No direct client writes to stock, financial records, roles or lifecycle states.

Checkout validates server prices, stock and totals, creates order and lines and reserves stock in one transaction; unique idempotency key scoped to customer and request fingerprint. Payment confirmation requires verified provider signature, amount, currency, reference and legal state transition. Deduplicate provider events using unique provider/event identity in order_events and atomically update transaction and order state. If provider requires independent event ingestion, replay or unmatched events, introduce dedicated payment_events before enabling it. Refunds are separate linked transactions, cannot exceed settled amount, and never implicitly restock. Receipts use immutable issuance fields and snapshots; if multiple documents, credit notes or legal retention require independent records, introduce receipts before launch. Security/admin audit beyond order and inventory events needs an approved append-only audit table or verified equivalent before production. Approved 2026-12-20: `public.audit_events` (append-only, written only by definer routines, read by super admins through `admin_team_history`), starting with team changes; other sensitive admin actions join it as their workflows are revised. Never compress unrelated records into JSON merely to avoid tables. Reporting uses the US business day (America/New_York) everywhere (2026-12-23); dashboard period figures come from read-only invoker functions over payments and orders, never from stored totals or estimates.

## RLS and grants
Default deny; enable RLS on every exposed table and explicitly grant only required operations. Anonymous users read safe published catalog fields only. Customers read own profiles, addresses, carts, orders and safe payment/tracking/receipt projections; ownership enforced through FK joins. Staff access based on active server-controlled user_roles and least privilege. No customer role assignment or direct financial/status/stock mutation. UPDATE requires SELECT and USING plus WITH CHECK. Never authorize via editable user_metadata. RLS does not hide columns: internal cost, provider payload and private settings require restricted column grants or protected server projections. Exposed views use security_invoker and underlying grants/RLS; privileged aggregation stays server-only unless explicitly reviewed. Storage policies restrict ownership/path/type/size; private receipts use authorized short-lived links. No secret keys in clients. Privileged routines require explicit authorization, narrow execute grants, safe search_path and security review.

## Verification and migration gates
Read DATABASE_REGISTRY.md before any database change. Inspect actual objects, grants and migration history; develop and test in isolation; review SQL, run security advisors, commit migrations, approve before production. Test anonymous and two unrelated customers, every staff role, revoked staff, cross-user access, column leakage, concurrent checkout, duplicate webhook, expiry, late payment, refunds and reconciliation. No manual production DDL or invented migration history. Existing deployed objects must never be renamed/dropped just to match this proposal. No application tables or views have been created by this document.

## Implementation status
This document is the target contract and is not relaxed to match the live database. Current status of each capability (implemented, verified, proposed, planned, pending) is kept in DATABASE_REGISTRY.md; the reconciliation plan is `docs/decisions/0001-database-reconciliation-plan.md`.

# Database architecture — proposed logical model
This is a design proposal, not a live schema or a fixed table quota. Confirm requirements and inspect existing schema before migrations. Supabase Auth owns identities; do not duplicate passwords. Use UUID identifiers, timestamptz UTC, foreign keys, explicit nullability and constraints. Display business dates in Africa/Accra. GHS amounts use integer pesewas or exact numeric with a consistent convention.

| Domain / proposed tables | Purpose and key relationships |
|---|---|
| profiles, staff_memberships | auth user FK; staff role and active status; server-controlled membership |
| categories, products, product_variants, product_media | category hierarchy; product variants/SKU unique; media metadata; publish status |
| inventory_balances, inventory_movements, stock_reservations | variant/location stock; immutable movement ledger; reservation expiry and order FK |
| locations | stock/fulfillment locations if needed; start with one approved location |
| customer_addresses | owner-scoped delivery addresses |
| carts, cart_items | customer or securely scoped guest cart; unique variant per cart |
| orders, order_items, order_status_events | order owner; immutable price/name snapshots; auditable state changes |
| payments, payment_events, refunds | order FK; provider reference unique; event deduplication; refund audit |
| shipments, shipment_events | order FK; tracking reference and fulfillment timeline |
| receipts | order/payment FK; unique receipt number; immutable issued totals |
| promotions | optional approved discounts with validity and eligibility |
| audit_events | actor, action, target, timestamp, redacted metadata |
| expenses | optional approved expense tracking for meaningful profit reporting |

Use views for reporting instead of duplicating totals; security_invoker views where exposed. Do not create AI tables until AI scope approved. Avoid hard deletion of referenced financial records; archive products. Index foreign keys and common filters; use unique constraints on SKU, payment provider event and idempotency key. Validate positive quantities, nonnegative amounts, valid transitions and currency consistency. Inventory balance must reconcile to movement ledger; define one atomic mutation path. Reservation expiry releases stock exactly once; payment arriving after expiry requires explicit exception handling, not silent oversell.

## RLS matrix
| Resource | Anonymous | Customer | Staff |
|---|---|---|---|
| Published catalog | read public fields | same | authorized catalog manager writes |
| Profiles/addresses | none | own rows only | limited support access when needed |
| Cart | secure guest mechanism only | own cart | no routine access |
| Orders/receipts | none | own records | assigned role read/write via controlled operations |
| Inventory | public availability projection only | same | inventory role |
| Payments/refunds | none | own safe status projection | finance role; verified server events write |
| Audit/roles | none | none | restricted owner/security role |

RLS policies use explicit TO roles and ownership/permission predicates, UPDATE USING plus WITH CHECK, appropriate SELECT policy and explicit grants. Never use editable user_metadata for authorization. Storage: public catalog media only after approval; private receipts and documents use short-lived authorized links; upload policies restrict path, type and size. Do not expose internal costs or provider payloads. Test anonymous, two distinct customers, each staff role, revoked staff and cross-user access. Test concurrent checkout, duplicate webhooks, reservation expiry and refund reconciliation.

## Migration workflow
Version SQL in GitHub; inspect existing schema first. Develop against isolated database, review SQL and rollback/forward-fix strategy, run security advisors and tests, approve before production. Never silently edit applied migration history. No schema has been created by this document.

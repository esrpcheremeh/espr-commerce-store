# Product requirements

> **Governed by `HUG_CHOICE_DESIGN_CONSTITUTION.md`** (owner-adopted 2026-12-14). Read it first. Every feature in scope here must comply with it. Conflicts are listed in its Annex A for the owner to decide; never resolve them silently.

## Purpose and scope
Ghana-only general-products commerce platform; owner can operate remotely from USA. Customer storefront and secure admin, backed by shared database. Product categories, delivery partners, tax rules, payment provider and legal business details remain unconfirmed. Demo customer Roland Cheremeh is illustrative, not a live account.

## Release 1 — proposed functional baseline
| Capability | Acceptance criteria |
|---|---|
| Browse/search | Published products only; category, search, filters, pagination; clear GHS prices and stock availability |
| Product detail | Images, description, variants, availability, delivery information; valid quantity selection |
| Cart | Add/edit/remove; server revalidates price and stock; clear totals and changes |
| Checkout | Ghana address/contact, delivery option, review totals, consent as required; no duplicate orders on retry |
| Payment | Supported Ghana Mobile Money/card provider after approval; pending/failed/success states; verified webhook and reconciliation |
| Orders | Customer sees own order history and status; admin can manage authorized orders; timeline of actual events |
| Receipt | Issued after verified payment; unique number, line items, totals, currency and date; downloadable authorized document |
| Tracking | Actual fulfillment updates, delivery status and tracking reference where available; no fake GPS or ETA |
| Admin catalog | Add/edit/archive products, variants, images, prices; validation, preview and publish controls |
| Inventory | Stock movements, reservations, adjustments with reasons, low-stock alerts; no negative available stock |
| Sales reports | Date filters, gross/net sales, refunds, order count, best sellers; profit only when reliable costs exist |
| Customers/team | Role-scoped access, customer contact information for legitimate fulfillment, staff invitation/revocation, audit trail |

## Lifecycle
Keep order, payment and fulfillment states separate. Proposed order: pending payment → confirmed → processing → completed; cancellation via permitted transition. Payment: pending, succeeded, failed, expired, partially refunded, refunded. Fulfillment: unfulfilled, preparing, dispatched, delivered, returned; exceptions recorded separately. Confirm transition matrix before implementation. Customer-facing labels should be simpler than internal states. Payment failure must not imply fulfillment; refund must not silently restock goods.

## Later phases
Promotions, advanced expenses/profit reporting, multi-location stock, AI forecasts and recommendations, automated support. POS, wholesale, international shipping and native mobile apps are not assumed in scope. Responsive web first. Obtain approval before expanding scope.

## Release gates
Verify end-to-end customer purchase in sandbox, failed and duplicate payment handling, authorized receipt, tracking, stock reconciliation, staff permissions, mobile accessibility and error recovery. Confirm legal disclosures, returns, delivery fees, taxes and payment settlement with owner before launch. Do not present mockups as live features.

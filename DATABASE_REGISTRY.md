# DATABASE_REGISTRY — authoritative object change control v1.2
Status: approved lean direction; all objects below are planned, not verified live. DATABASE_ARCHITECTURE.md owns logical contracts. Migration files own executable definitions. The live database owns actual business records. Reconcile all three before changing anything.

## Table register
- `profiles` — planned
- `user_roles` — planned
- `customer_addresses` — planned
- `categories` — planned
- `products` — planned
- `product_variants` — planned
- `product_images` — planned
- `inventory_movements` — planned
- `carts` — planned
- `cart_items` — planned
- `orders` — planned
- `order_items` — planned
- `payment_transactions` — planned
- `order_events` — planned
- `store_settings` — planned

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

## Lifecycle
Planned → migration reviewed → isolated tests passed → applied to named environment → verified. Record evidence and date; never infer deployment from documentation. No actual database inventory has been verified yet.

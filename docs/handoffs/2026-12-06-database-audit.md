# ESPR – Read-only DB / Security Audit (2026-12-06)

Project: **esrp** · ref `ybsuaggxkixarxfvdumz` · eu-west-1 (Ireland) · Postgres 17.12 · ACTIVE_HEALTHY
Method: Supabase Management API, `database/query/read-only` endpoint (role `supabase_read_only_user`), plus advisors and auth config. No writes made.
Compared against `DATABASE_REGISTRY.md` v1.2 and `DATABASE_ARCHITECTURE.md` v1.2 (see "Registry and architecture reconciliation").

## Inventory
- **15 tables (public), all RLS enabled** (none FORCE RLS): cart_items, carts, categories, customer_addresses, inventory_movements, order_events, order_items, orders, payment_transactions, product_images, product_variants, products, profiles, store_settings, user_roles.
- **15 views, all `security_invoker=true`**: v_product_catalog, v_product_availability (anon+auth), v_low_stock, v_inventory_summary, v_daily_sales, v_monthly_sales, v_top_selling_products, v_sales_by_category, v_customer_history, v_order_tracking, v_order_receipt, v_payment_summary, v_business_overview, v_customer_insights, v_ai_sales_metrics (auth only; RLS of base tables limits to admin/own).
- 1 sequence: orders_order_number_seq.
- Money in pesewas (bigint), currency fixed to GHS, country fixed to GH via CHECKs.
- Extensions: pgcrypto, uuid-ossp, pg_stat_statements (in `extensions`), supabase_vault.
- Data: 0 auth users, 0 roles, 0 products, 0 orders. store_settings seeded (store_name, currency, country_code, timezone; all public).
- Storage: **no buckets, no storage policies** (product_images.storage_path / categories.image_path have nowhere to point yet).

## Owner corrections – verified live ✅
| Function | Expected | Live |
|---|---|---|
| private.espr_handle_new_user | SECURITY DEFINER | DEFINER, `search_path=""`, EXECUTE postgres only; fired by trigger `espr_on_auth_user_created` on auth.users |
| private.espr_is_admin | SECURITY INVOKER | INVOKER, `search_path=""`, EXECUTE authenticated (not anon) |
| private.espr_adjust_inventory | SECURITY DEFINER, anon/auth revoked | DEFINER, `search_path=""`, EXECUTE postgres only |

`private` schema: USAGE for authenticated only (not anon); not exposed via the API.

## Grants model
Table-level: anon = SELECT on catalog tables/views only; authenticated = SELECT everywhere + DELETE on cart_items, customer_addresses, product_images. INSERT/UPDATE are **column-level** grants (e.g. no `stock_quantity`, `user_id` updates, no writes to orders/payments/inventory). Combined with RLS this looks deliberate and tight.

## Findings
| # | Severity | Finding | Suggested action (needs approval) |
|---|---|---|---|
| F1 | Medium | **No migration history** — `supabase_migrations` schema does not exist; schema was applied outside the CLI. Repo has no migrations. | Generate a baseline migration from live schema (`supabase db dump` / pg_dump schema-only) and record it as applied (`migration repair`), no DB change. |
| F2 | Low (advisor WARN) | `public.rls_auto_enable()` SECURITY DEFINER, EXECUTE granted to PUBLIC/anon/authenticated. It is an event-trigger function (cannot really be invoked via RPC) used by event trigger `ensure_rls`. | `REVOKE EXECUTE ... FROM PUBLIC, anon, authenticated;` — or document as accepted. Confirm whether it is in the registry. |
| F3 | Question | `espr_adjust_inventory` is not executable by **service_role** either (postgres only). Server code using the service key cannot call it. | Confirm intended caller; if server-side, `GRANT EXECUTE ... TO service_role`. |
| F4 | Low | anon/authenticated have USAGE on `orders_order_number_seq` (default). Harmless (no INSERT on orders), but can burn numbers via `nextval` only if exposed — it isn't via PostgREST. | Optional revoke for hygiene. |
| F5 | Perf INFO | FKs `inventory_movements.performed_by`, `order_events.performed_by` unindexed. | Add indexes in a later migration. |
| F6 | Perf WARN | Multiple permissive SELECT policies for `authenticated` on 9 tables (admin + own/public). | Optional: merge into one policy per table with `OR`. Not a security issue. |
| F7 | Config | Auth: `site_url=http://localhost:3000`, empty redirect allow-list, password min length 6, no character rules, no CAPTCHA. Signups open, email confirm on. | Before launch: set prod site_url/redirects, min length ≥ 8–10, consider CAPTCHA. |
| F8 | Gap | No storage buckets / policies for product & category images. | Plan `product-images` bucket (public read, admin write) in a migration. |
| F9 | Info | No `customer` role auto-assignment visible in policies; `user_roles` readable own-only. Verify `espr_handle_new_user` body matches registry (inserts profile + role?). | Review function body vs registry. |

## Integrations
- **Supabase token** (ESPR account): sees only project `esrp`. Lacks `organizations_read`, so org name `esrpcheremeh` could not be confirmed directly (project org id `xbrljoqygbkrhwkblykk`).
- **Vercel token**: user `esrpcheremeh-8642`, team **ESRP** (`esrp`, hobby). **0 projects** in personal scope and team scope — no existing project, no GitHub link, so no duplicates either.

## Registry and architecture reconciliation
All 15 registered tables and all 15 registered views **exist live** in `esrp`, but none went through the registry lifecycle (no reviewed migration, no tests). The registry status is therefore "live, unreviewed" rather than "planned" or "verified". Live functions/triggers are not registered at all.

Live vs `DATABASE_ARCHITECTURE.md` v1.2 contract gaps:

| Table | Contract requires | Live has | Gap |
|---|---|---|---|
| product_variants | on_hand, **reserved**, reorder_threshold, optional cost_minor; reserved <= on_hand | stock_quantity, low_stock_threshold; no reserved, no cost | No reservation support; `v_product_availability` cannot compute on_hand − reserved |
| products | publication status, **archived_at** | status (draft/active/archived) | archived_at missing |
| product_images | optional **variant FK** (validated against product) | product FK, is_primary | variant link missing |
| user_roles | role, **active/revoked status, granted_by**, timestamps | user_id, role, created_at | No revocation or grant audit |
| profiles | display name, contact | full_name, phone | OK |
| inventory_movements | optional **order FK**, actor, signed **on-hand and reserved** deltas, unique op key | quantity_delta, reference_id (no FK), performed_by, idempotency_key | No reserved delta, no order FK |
| orders | **separate order / payment / fulfillment states**, reservation state + expiry, **receipt number + issued_at**, idempotency key scoped to customer | single `status`, tracking_number, globally unique checkout_key | Missing payment/fulfillment states, reservation, receipt fields |
| order_items | SKU/name/price/qty + **tax/discount** snapshots, optional cost snapshot | SKU/name/price/qty, line_total | tax/discount/cost snapshots missing |
| payment_transactions | kind, parent for refunds, provider ref, amount, status, idempotency | all present, refund→parent CHECK | OK |
| order_events | event kind, **previous/new state**, actor, **provider event id (unique)**, redacted metadata | status, description, customer_visible, performed_by | No webhook dedup key; no prev/new state |
| store_settings | typed keys, values, **revision** | key, value jsonb, is_public, updated_at | revision missing |
| carts / cart_items / customer_addresses / categories | as contracted | one active cart per user, unique cart/variant, one default address, no self-parent | OK (category cycle check is only self-parent, not deep cycles) |

Not in architecture: no Storage buckets/policies; no security/admin audit table (architecture requires one or a verified equivalent before production).

## Proposed schema-to-migrations sync plan (not executed)
1. **Baseline capture (no DB change):** `supabase db dump --schema public,private` (plus the `auth.users` trigger and event trigger) into `supabase/migrations/<timestamp>_baseline_live_schema.sql`. Review the SQL, confirm it reproduces the live schema in a local/branch database, then record it as applied with `supabase migration repair --status applied <timestamp>` (this only writes the `supabase_migrations` history table — needs owner approval).
2. **Register live objects** in `DATABASE_REGISTRY.md` with the baseline migration ID, status "applied, not yet tested".
3. **Tests before any change:** RLS tests in `supabase/tests/` for anon, two unrelated customers, admin, revoked staff, column leakage (per architecture gates).
4. **Forward migrations, one concern each, each approved separately:**
   a. Security hygiene: revoke EXECUTE on `public.rls_auto_enable()`; decide `espr_adjust_inventory` caller grant.
   b. Contract alignment (needs product decisions, data is empty so low migration risk): reservation columns, order payment/fulfillment states + reservation expiry + receipt fields, order_events provider event id + prev/new state, user_roles status/granted_by, item tax/discount snapshots, products.archived_at, store_settings revision, image variant FK.
   c. Storage: product/category image bucket and policies.
   d. Performance: FK indexes on `performed_by` columns; consolidate permissive SELECT policies.
5. Re-run advisors after each migration; update registry lifecycle with evidence and date.

## Access notes
- Plain `git push` from the Claude cloud session is refused for its linked GitHub identity; this branch was published through the GitHub MCP plugin (acting as `esrpcheremeh` with a repository-scoped fine-grained token stored on the ESPR cloud environment).

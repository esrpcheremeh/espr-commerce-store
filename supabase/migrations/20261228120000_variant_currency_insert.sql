-- Product editor (owner report 2026-12-27): admins could not add a new product's option. The editor
-- inserts the option in the store's currency (USD), but authenticated had no INSERT on
-- product_variants.currency, so every insert was refused (403) and the default (GHS) never applied.
-- Grants INSERT on currency only. Admin-only still holds through the espr_admin_insert policy, the
-- currency check keeps it to GHS or USD, and stock_quantity stays writable only through adjust_inventory.
GRANT INSERT (currency) ON public.product_variants TO authenticated;

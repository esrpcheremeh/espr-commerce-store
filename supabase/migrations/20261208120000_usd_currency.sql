-- Owner-approved 2026-12-08 ("Approve USD database change"): Hug Choice LLC sells in US dollars.
-- Allow USD alongside GHS on prices, orders and payment records. No table, column or data change.
-- Money columns keep their *_pesewas names; they hold integer minor units (cents for USD).
-- Orders stay closed for the US market until payments and New York sales tax are built.

ALTER TABLE public.product_variants
  DROP CONSTRAINT product_variants_currency_check,
  ADD CONSTRAINT product_variants_currency_check CHECK (currency IN ('GHS', 'USD'));

ALTER TABLE public.orders
  DROP CONSTRAINT orders_currency_check,
  ADD CONSTRAINT orders_currency_check CHECK (currency IN ('GHS', 'USD'));

ALTER TABLE public.payment_transactions
  DROP CONSTRAINT payment_transactions_currency_check,
  ADD CONSTRAINT payment_transactions_currency_check CHECK (currency IN ('GHS', 'USD'));

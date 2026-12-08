-- Assertions for 20261208120000_usd_currency.
DO $$
DECLARE cat uuid := gen_random_uuid(); prod uuid := gen_random_uuid();
BEGIN
  INSERT INTO public.categories(id, name, slug) VALUES (cat, 'T60 category', 't60-category');
  INSERT INTO public.products(id, category_id, name, slug) VALUES (prod, cat, 'T60 product', 't60-product');
  INSERT INTO public.product_variants(product_id, sku, price_pesewas, currency) VALUES (prod, 'T60-USD', 1999, 'USD');
  INSERT INTO public.product_variants(product_id, sku, price_pesewas, currency) VALUES (prod, 'T60-GHS', 1999, 'GHS');
  RAISE NOTICE 'PASS T60 prices can be in USD or GHS';
  BEGIN
    INSERT INTO public.product_variants(product_id, sku, price_pesewas, currency) VALUES (prod, 'T60-EUR', 1999, 'EUR');
    RAISE EXCEPTION 'FAIL T61: EUR accepted';
  EXCEPTION WHEN check_violation THEN RAISE NOTICE 'PASS T61 other currencies are rejected'; END;
  IF (SELECT count(*) FROM pg_constraint WHERE conname IN ('orders_currency_check', 'payment_transactions_currency_check')
      AND pg_get_constraintdef(oid) LIKE '%USD%') <> 2 THEN RAISE EXCEPTION 'FAIL T62: orders/payments do not allow USD'; END IF;
  RAISE NOTICE 'PASS T62 orders and payment records allow USD';
  DELETE FROM public.product_variants WHERE product_id = prod;
  DELETE FROM public.products WHERE id = prod;
  DELETE FROM public.categories WHERE id = cat;
END $$;

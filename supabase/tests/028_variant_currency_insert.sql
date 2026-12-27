-- 028: an admin can add a product option in the store's currency; visitors still cannot add options.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$ DECLARE v uuid; BEGIN
  INSERT INTO public.product_variants(product_id, name, sku, price_pesewas, currency, low_stock_threshold, attributes, is_active)
  VALUES ('20000000-0000-0000-0000-000000000001', 'Test option', 'T290-OPTION', 1000, 'USD', 5, '{}', true) RETURNING id INTO v;
  IF (SELECT currency FROM public.product_variants WHERE id = v) <> 'USD' OR (SELECT stock_quantity FROM public.product_variants WHERE id = v) <> 0 THEN RAISE EXCEPTION 'FAIL T290: row'; END IF;
  RAISE NOTICE 'PASS T290 an admin can add a product option in US dollars';
  BEGIN
    INSERT INTO public.product_variants(product_id, name, sku, price_pesewas, stock_quantity, attributes) VALUES ('20000000-0000-0000-0000-000000000001', 'X', 'T291-X', 1, 5, '{}');
    RAISE EXCEPTION 'FAIL T291: stock set directly';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T291 stock is still never set directly on insert'; END;
END $$;
RESET ROLE;

-- Users b and c hold the owner role by now (019, 020), so the outsider is a signed-out visitor.
SET ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', false);
DO $$ BEGIN
  BEGIN
    INSERT INTO public.product_variants(product_id, name, sku, price_pesewas, currency, attributes) VALUES ('20000000-0000-0000-0000-000000000001', 'X', 'T292-X', 1, 'USD', '{}');
    RAISE EXCEPTION 'FAIL T292: visitor added an option';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T292 a signed-out visitor cannot add a product option'; END;
END $$;
RESET ROLE;
DELETE FROM public.product_variants WHERE sku = 'T290-OPTION';

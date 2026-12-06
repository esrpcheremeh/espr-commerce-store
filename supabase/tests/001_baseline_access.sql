-- Baseline access-control assertions. Any failure raises and stops the run.
DO $$ BEGIN
  IF (SELECT count(*) FROM public.profiles) <> 3 THEN RAISE EXCEPTION 'FAIL T01: signup trigger did not create 3 profiles'; END IF;
  IF (SELECT count(*) FROM public.user_roles WHERE role = 'customer') <> 3 THEN RAISE EXCEPTION 'FAIL T01: signup trigger did not create customer roles'; END IF;
  RAISE NOTICE 'PASS T01 signup trigger creates profile and customer role';
END $$;

SET ROLE anon;
DO $$ BEGIN
  IF (SELECT string_agg(slug, ',') FROM public.products WHERE NOT is_starter) IS DISTINCT FROM 'live' THEN RAISE EXCEPTION 'FAIL T02: anon sees non-active products'; END IF;
  RAISE NOTICE 'PASS T02 anon sees only active products';
  BEGIN PERFORM 1 FROM public.orders; RAISE EXCEPTION 'FAIL T03: anon can read orders';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T03 anon cannot read orders'; END;
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
DO $$ BEGIN
  IF (SELECT count(*) FROM public.orders) <> 0 THEN RAISE EXCEPTION 'FAIL T04: customer sees another customer''s orders'; END IF;
  RAISE NOTICE 'PASS T04 customer cannot see other customers'' orders';
  BEGIN INSERT INTO public.orders(user_id, checkout_key, subtotal_pesewas, delivery_address) VALUES ('00000000-0000-0000-0000-00000000000c', 'ck-c', 1, '{}');
        RAISE EXCEPTION 'FAIL T05: customer inserted an order directly';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T05 customer cannot insert orders directly'; END;
  BEGIN UPDATE public.product_variants SET stock_quantity = 999; RAISE EXCEPTION 'FAIL T06: customer updated stock';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T06 customer cannot update stock'; END;
  BEGIN INSERT INTO public.user_roles(user_id, role) VALUES ('00000000-0000-0000-0000-00000000000c', 'admin'); RAISE EXCEPTION 'FAIL T07: customer granted a role';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T07 customer cannot assign roles'; END;
  BEGIN PERFORM private.espr_adjust_inventory('30000000-0000-0000-0000-000000000001', 'restock', 1, 'k0', 'x');
        RAISE EXCEPTION 'FAIL T08: customer adjusted inventory';
  EXCEPTION WHEN insufficient_privilege OR raise_exception THEN
        IF SQLERRM LIKE 'FAIL%' THEN RAISE; END IF;
        RAISE NOTICE 'PASS T08 customer cannot adjust inventory (%)', SQLERRM; END;
END $$;
RESET ROLE;

DO $$ BEGIN
  IF (SELECT stock_quantity FROM public.product_variants WHERE sku = 'SKU1') <> 5 THEN RAISE EXCEPTION 'FAIL T09: stock changed by customer attempts'; END IF;
  RAISE NOTICE 'PASS T09 stock unchanged after customer attempts';
END $$;

-- Assertions for 20261223150000_product_shipping_specs.
DO $$ BEGIN
  IF (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'products'
      AND column_name IN ('key_features', 'specifications', 'weight_grams', 'package_length_mm', 'package_width_mm', 'package_height_mm')) <> 6
  THEN RAISE EXCEPTION 'FAIL T250: columns missing'; END IF;
  IF EXISTS (SELECT 1 FROM public.products WHERE cardinality(key_features) > 0 OR specifications <> '[]'::jsonb OR weight_grams IS NOT NULL)
  THEN RAISE EXCEPTION 'FAIL T250: existing products gained values'; END IF;
  RAISE NOTICE 'PASS T250 new product fields start empty';
END $$;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$
DECLARE pid uuid := (SELECT product_id FROM public.product_variants WHERE id = '30000000-0000-0000-0000-0000000000a3');
BEGIN
  UPDATE public.products SET key_features = ARRAY['Braided', '6 ft'], specifications = '[{"name":"Length","value":"6 ft"}]',
    weight_grams = 120, package_length_mm = 200, package_width_mm = 120, package_height_mm = 30 WHERE id = pid;
  IF (SELECT weight_grams FROM public.products WHERE id = pid) <> 120 THEN RAISE EXCEPTION 'FAIL T251: admin could not save'; END IF;
  BEGIN UPDATE public.products SET weight_grams = 0 WHERE id = pid; RAISE EXCEPTION 'FAIL T251: zero weight accepted';
  EXCEPTION WHEN check_violation THEN NULL; END;
  BEGIN UPDATE public.products SET key_features = ARRAY['1','2','3','4','5','6','7','8','9'] WHERE id = pid; RAISE EXCEPTION 'FAIL T251: nine features accepted';
  EXCEPTION WHEN check_violation THEN NULL; END;
  BEGIN UPDATE public.products SET specifications = '{"a":1}' WHERE id = pid; RAISE EXCEPTION 'FAIL T251: non-list specifications accepted';
  EXCEPTION WHEN check_violation THEN NULL; END;
  RAISE NOTICE 'PASS T251 admins save checked shipping and specification fields';
END $$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', false);
DO $$
DECLARE n int;
BEGIN
  UPDATE public.products SET weight_grams = 999 WHERE true;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n > 0 THEN RAISE EXCEPTION 'FAIL T252: a customer changed products'; END IF;
  RAISE NOTICE 'PASS T252 customers cannot change product fields';
END $$;
RESET ROLE;

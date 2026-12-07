-- Assertions for 20261207090000_distance_delivery_fee (values match src/config/delivery.test.ts).
DO $$
BEGIN
  IF private.espr_delivery_fee('Greater Accra', 5.556, -0.182) <> 1000 THEN RAISE EXCEPTION 'FAIL T40: minimum fee at the dispatch point'; END IF;
  IF private.espr_delivery_fee('Greater Accra', 5.6357, -0.1618) <> 1900 THEN RAISE EXCEPTION 'FAIL T40: East Legon fee %', private.espr_delivery_fee('Greater Accra', 5.6357, -0.1618); END IF;
  IF private.espr_delivery_fee('Ashanti', 6.6885, -1.6244) <> 5700 THEN RAISE EXCEPTION 'FAIL T40: Kumasi fee %', private.espr_delivery_fee('Ashanti', 6.6885, -1.6244); END IF;
  IF private.espr_delivery_fee('Upper East', 11.06, -0.24) <> 12000 THEN RAISE EXCEPTION 'FAIL T40: fee cap'; END IF;
  RAISE NOTICE 'PASS T40 delivery priced by distance, same as the storefront';
  IF private.espr_delivery_fee('Ashanti', 51.5, -0.1) <> 5700 OR private.espr_delivery_fee('Ashanti', NULL, NULL) <> 5700 THEN RAISE EXCEPTION 'FAIL T41: fallback to region capital'; END IF;
  RAISE NOTICE 'PASS T41 coordinates outside Ghana fall back to the region capital';
  IF has_function_privilege('authenticated', 'private.espr_delivery_fee(text, double precision, double precision)', 'EXECUTE') THEN RAISE EXCEPTION 'FAIL T42: fee function exposed'; END IF;
  IF to_regprocedure('private.espr_delivery_fee(text, bigint)') IS NOT NULL THEN RAISE EXCEPTION 'FAIL T42: old fee function still present'; END IF;
  RAISE NOTICE 'PASS T42 fee function private; free-delivery version removed';
END $$;

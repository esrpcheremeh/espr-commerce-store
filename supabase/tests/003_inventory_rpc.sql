-- Assertions for 20261206120200_inventory_adjustment_rpc.
SET ROLE anon;
DO $$ BEGIN
  BEGIN PERFORM public.adjust_inventory('30000000-0000-0000-0000-000000000001', 'restock', 1, 'k-anon', 'x');
        RAISE EXCEPTION 'FAIL T12: anon adjusted inventory';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T12 anon cannot call adjust_inventory'; END;
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
DO $$ BEGIN
  BEGIN PERFORM public.adjust_inventory('30000000-0000-0000-0000-000000000001', 'restock', 1, 'k-cust', 'x');
        RAISE EXCEPTION 'FAIL T13: customer adjusted inventory';
  EXCEPTION WHEN raise_exception THEN
        IF SQLERRM <> 'Unauthorized inventory operation' THEN RAISE; END IF;
        RAISE NOTICE 'PASS T13 customer rejected by role check'; END;
END $$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$
DECLARE first_id uuid; replay_id uuid;
BEGIN
  first_id  := public.adjust_inventory('30000000-0000-0000-0000-000000000001', 'restock', 3, 'k-1', 'delivery 1');
  replay_id := public.adjust_inventory('30000000-0000-0000-0000-000000000001', 'restock', 3, 'k-1', 'delivery 1');
  IF first_id IS DISTINCT FROM replay_id THEN RAISE EXCEPTION 'FAIL T14: replay created a second movement'; END IF;
  RAISE NOTICE 'PASS T14 admin restock succeeds and replay is idempotent';
  BEGIN PERFORM public.adjust_inventory('30000000-0000-0000-0000-000000000001', 'restock', 4, 'k-1', 'delivery 1');
        RAISE EXCEPTION 'FAIL T15: conflicting key reuse accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Conflicting inventory transaction' THEN RAISE; END IF;
        RAISE NOTICE 'PASS T15 conflicting key reuse rejected'; END;
  BEGIN PERFORM public.adjust_inventory('30000000-0000-0000-0000-000000000001', 'sale', -1, 'k-2', 'manual sale');
        RAISE EXCEPTION 'FAIL T16: manual sale accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Invalid inventory movement type' THEN RAISE; END IF;
        RAISE NOTICE 'PASS T16 manual sale movement rejected'; END;
  BEGIN PERFORM public.adjust_inventory('30000000-0000-0000-0000-000000000001', 'damage', -100, 'k-3', 'too many');
        RAISE EXCEPTION 'FAIL T17: overdraw accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Insufficient stock' THEN RAISE; END IF;
        RAISE NOTICE 'PASS T17 overdraw rejected'; END;
END $$;
RESET ROLE;

DO $$ BEGIN
  IF (SELECT stock_quantity FROM public.product_variants WHERE sku = 'SKU1') <> 8 THEN RAISE EXCEPTION 'FAIL T18: stock is not 8'; END IF;
  IF (SELECT count(*) FROM public.inventory_movements) <> 1
     OR (SELECT bool_and(performed_by = '00000000-0000-0000-0000-00000000000a') FROM public.inventory_movements) IS NOT TRUE THEN
    RAISE EXCEPTION 'FAIL T18: ledger does not match (one row, actor = admin)';
  END IF;
  RAISE NOTICE 'PASS T18 stock and ledger agree; actor recorded';
END $$;

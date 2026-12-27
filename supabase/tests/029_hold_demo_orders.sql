-- 029: a store-made order with the internal note "Held for demo" stops moving by itself.
CREATE TEMP TABLE t_hold (id uuid);
GRANT ALL ON t_hold TO authenticated;
UPDATE public.product_variants SET stock_quantity = 20 WHERE id = '30000000-0000-0000-0000-0000000000a3';
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
INSERT INTO t_hold SELECT public.place_order('k-hold-000001', '[{"variant_id":"30000000-0000-0000-0000-0000000000a3","quantity":1}]'::jsonb,
  '{"country":"US","recipient_name":"Jane Doe","phone":"+12125550123","email":"jane@example.com","address_line":"350 5th Ave","city":"New York","region":"NY","postal_code":"10118"}'::jsonb, 'card');
RESET ROLE;
UPDATE public.order_events SET created_at = now() - interval '1 hour' WHERE order_id = (SELECT id FROM t_hold);
UPDATE public.orders SET is_simulated = true WHERE id = (SELECT id FROM t_hold);

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$ DECLARE o uuid := (SELECT id FROM t_hold); BEGIN
  PERFORM public.admin_note_order(o, 'Held for demo');
  PERFORM public.progress_my_orders();
  IF (SELECT status FROM public.orders WHERE id = o) <> 'confirmed' THEN RAISE EXCEPTION 'FAIL T293: held order moved to %', (SELECT status FROM public.orders WHERE id = o); END IF;
  RAISE NOTICE 'PASS T293 a held test order keeps its status';
END $$;
RESET ROLE;

DELETE FROM public.order_events WHERE order_id = (SELECT id FROM t_hold) AND description = 'Held for demo';
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$ DECLARE o uuid := (SELECT id FROM t_hold); BEGIN
  PERFORM public.progress_my_orders();
  IF (SELECT status FROM public.orders WHERE id = o) <> 'delivered' THEN RAISE EXCEPTION 'FAIL T294: unheld order did not move'; END IF;
  RAISE NOTICE 'PASS T294 without the note a test order moves on as before';
END $$;
RESET ROLE;

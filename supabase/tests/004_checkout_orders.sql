-- Assertions for 20261206180000_checkout_orders_and_starter_catalog.
-- Users: ...0a admin, ...0b customer B, ...0c customer C. Variant SKU1: 1000 pesewas, stock 5.
UPDATE public.product_variants SET stock_quantity = 5 WHERE sku = 'SKU1'; -- earlier tests restocked it
CREATE TEMP TABLE t_ids (k text PRIMARY KEY, id uuid);
GRANT ALL ON t_ids TO authenticated;

SET ROLE anon;
DO $$ BEGIN
  BEGIN PERFORM public.place_order('k-anon-0001', '[]', '{}', 'momo'); RAISE EXCEPTION 'FAIL T20: anon placed an order';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T20 anon cannot place orders'; END;
  IF (SELECT count(*) FROM public.v_product_catalog WHERE sku LIKE 'ESPR-%') <> 23 THEN RAISE EXCEPTION 'FAIL T21: starter catalogue not published'; END IF;
  RAISE NOTICE 'PASS T21 starter catalogue (20 products, 23 options) is visible to shoppers';
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
DO $$
DECLARE v_id uuid; v_replay uuid; v_total bigint; addr jsonb := '{"recipient_name":"Ama Mensah","phone":"+233241234567","place":"East Legon","city":"Accra","region":"Greater Accra","address_line":"12 Lagos Avenue","digital_address":"GA-183-8164","extra":"ignored"}';
BEGIN
  v_id := public.place_order('k-b-000001', '[{"variant_id":"30000000-0000-0000-0000-000000000001","quantity":1},{"variant_id":"30000000-0000-0000-0000-000000000001","quantity":1}]', addr, 'momo');
  SELECT total_pesewas INTO v_total FROM public.orders WHERE id = v_id;
  IF v_total <> 3000 THEN RAISE EXCEPTION 'FAIL T22: total % (expected 2000 + 1000 delivery)', v_total; END IF;
  IF (SELECT stock_quantity FROM public.product_variants WHERE id = '30000000-0000-0000-0000-000000000001') <> 3 THEN RAISE EXCEPTION 'FAIL T22: stock not deducted'; END IF;
  IF (SELECT count(*) FROM public.payment_transactions WHERE order_id = v_id AND status = 'succeeded' AND provider = 'simulated') <> 1 THEN RAISE EXCEPTION 'FAIL T22: payment not recorded'; END IF;
  IF (SELECT delivery_address ? 'extra' FROM public.orders WHERE id = v_id) THEN RAISE EXCEPTION 'FAIL T22: unknown address field stored'; END IF;
  RAISE NOTICE 'PASS T22 order priced from the database, stock deducted, simulated payment recorded';
  v_replay := public.place_order('k-b-000001', '[{"variant_id":"30000000-0000-0000-0000-000000000001","quantity":1}]', addr, 'momo');
  IF v_replay <> v_id THEN RAISE EXCEPTION 'FAIL T23: replay created a second order'; END IF;
  RAISE NOTICE 'PASS T23 checkout is idempotent';
  INSERT INTO t_ids VALUES ('b-paid', v_id);
  BEGIN PERFORM public.place_order('k-b-000002', '[{"variant_id":"30000000-0000-0000-0000-000000000001","quantity":4}]', addr, 'momo'); RAISE EXCEPTION 'FAIL T24: oversold';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Out of stock: Live' THEN RAISE; END IF; RAISE NOTICE 'PASS T24 cannot buy more than in stock'; END;
  BEGIN PERFORM public.place_order('k-b-000003', '[{"variant_id":"30000000-0000-0000-0000-000000000001","quantity":1}]', addr || '{"phone":"12345"}', 'momo'); RAISE EXCEPTION 'FAIL T25: bad phone accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Invalid address' THEN RAISE; END IF; RAISE NOTICE 'PASS T25 address and phone are validated'; END;
  BEGIN PERFORM public.place_order('k-b-000004', '[{"variant_id":"not-a-uuid","quantity":1}]', addr, 'momo'); RAISE EXCEPTION 'FAIL T26: bad item accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Invalid items' THEN RAISE; END IF; RAISE NOTICE 'PASS T26 malformed items rejected'; END;
  v_id := public.place_order('k-b-000005', '[{"variant_id":"30000000-0000-0000-0000-000000000001","quantity":1}]', addr, 'cod');
  INSERT INTO t_ids VALUES ('b-cod', v_id);
  IF (SELECT count(*) FROM public.payment_transactions WHERE order_id = v_id) <> 1 THEN RAISE EXCEPTION 'FAIL T27: own payment not readable'; END IF;
  RAISE NOTICE 'PASS T27 customers read their own payment status';
END $$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
DO $$ BEGIN
  IF (SELECT count(*) FROM public.orders o JOIN t_ids t ON t.id = o.id) <> 0 OR (SELECT count(*) FROM public.payment_transactions p JOIN t_ids t ON t.id = p.order_id) <> 0 THEN
    RAISE EXCEPTION 'FAIL T28: customer C sees B''s orders or payments'; END IF;
  RAISE NOTICE 'PASS T28 customers cannot see each other''s orders or payments';
  BEGIN PERFORM public.place_order('k-b-000001', '[{"variant_id":"30000000-0000-0000-0000-000000000001","quantity":1}]', '{}', 'momo'); RAISE EXCEPTION 'FAIL T29: key hijack';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Conflicting checkout' THEN RAISE; END IF; RAISE NOTICE 'PASS T29 another customer cannot reuse a checkout key'; END;
  BEGIN PERFORM public.cancel_my_order((SELECT id FROM t_ids WHERE k = 'b-cod')); RAISE EXCEPTION 'FAIL T30: C cancelled B''s order';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Order not found' THEN RAISE; END IF; RAISE NOTICE 'PASS T30 customers cannot cancel other customers'' orders'; END;
  BEGIN PERFORM public.remove_starter_data(); RAISE EXCEPTION 'FAIL T31: customer reset the store';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Unauthorized' THEN RAISE; END IF; RAISE NOTICE 'PASS T31 only owner/admin can remove starter data'; END;
END $$;
RESET ROLE;

-- Back-date B's paid order by 11 minutes so the simulated shipment clock (10 minutes from confirmation) has run.
UPDATE public.orders SET created_at = now() - interval '11 minutes' WHERE id = (SELECT id FROM t_ids WHERE k = 'b-paid');
UPDATE public.order_events SET created_at = now() - interval '11 minutes' WHERE order_id = (SELECT id FROM t_ids WHERE k = 'b-paid');

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
DO $$ DECLARE v_paid uuid := (SELECT id FROM t_ids WHERE k = 'b-paid'); v_cod uuid := (SELECT id FROM t_ids WHERE k = 'b-cod'); BEGIN
  PERFORM public.progress_my_orders();
  IF (SELECT status FROM public.orders WHERE id = v_paid) <> 'delivered' OR (SELECT count(*) FROM public.order_events WHERE order_id = v_paid) <> 6 THEN
    RAISE EXCEPTION 'FAIL T32: order did not progress to delivered'; END IF;
  IF (SELECT status FROM public.orders WHERE id = v_cod) <> 'confirmed' THEN RAISE EXCEPTION 'FAIL T32: new order advanced early'; END IF;
  RAISE NOTICE 'PASS T32 simulated orders progress on schedule';
  BEGIN PERFORM public.cancel_my_order(v_paid); RAISE EXCEPTION 'FAIL T33: delivered order cancelled';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Order can no longer be cancelled' THEN RAISE; END IF; RAISE NOTICE 'PASS T33 delivered orders cannot be cancelled'; END;
  PERFORM public.cancel_my_order(v_cod);
  IF (SELECT status FROM public.orders WHERE id = v_cod) <> 'cancelled'
     OR (SELECT stock_quantity FROM public.product_variants WHERE id = '30000000-0000-0000-0000-000000000001') <> 3
     OR (SELECT status FROM public.payment_transactions WHERE order_id = v_cod) <> 'cancelled' THEN
    RAISE EXCEPTION 'FAIL T34: cancel did not restock or void payment'; END IF;
  RAISE NOTICE 'PASS T34 cancelling restocks and voids pay-on-delivery';
END $$;
DO $$ DECLARE v_id uuid; BEGIN
  v_id := public.place_order('k-b-000006', '[{"variant_id":"30000000-0000-0000-0000-000000000001","quantity":1}]', '{"recipient_name":"Ama","phone":"+233241234567","place":"Osu","city":"Accra","region":"Greater Accra","address_line":"5 Oxford St"}', 'card');
  PERFORM public.cancel_my_order(v_id);
  IF (SELECT count(*) FROM public.payment_transactions WHERE order_id = v_id AND transaction_type = 'refund' AND status = 'succeeded') <> 1 THEN RAISE EXCEPTION 'FAIL T35: no refund'; END IF;
  RAISE NOTICE 'PASS T35 cancelling a paid order records a refund';
END $$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$ DECLARE r jsonb; BEGIN
  r := public.remove_starter_data();
  IF (r->>'products_removed')::int <> 20 OR (r->>'orders_removed')::int <> 3 THEN RAISE EXCEPTION 'FAIL T36: unexpected result %', r; END IF;
  IF (SELECT count(*) FROM public.products WHERE is_starter) <> 0 OR (SELECT count(*) FROM public.orders WHERE is_simulated) <> 0 THEN RAISE EXCEPTION 'FAIL T36: starter data left'; END IF;
  IF (SELECT count(*) FROM public.orders WHERE checkout_key = 'ck-b') <> 1 OR (SELECT count(*) FROM public.products WHERE slug = 'live') <> 1 THEN RAISE EXCEPTION 'FAIL T36: real data removed'; END IF;
  IF EXISTS (SELECT 1 FROM public.categories WHERE image_path LIKE '/preview/%') THEN RAISE EXCEPTION 'FAIL T36: starter category photos left'; END IF;
  RAISE NOTICE 'PASS T36 admin removes starter products and test orders, real records untouched';
END $$;
RESET ROLE;

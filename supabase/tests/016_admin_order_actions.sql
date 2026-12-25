-- Assertions for 20261218120000_admin_order_actions (uses the USD cable from 008).
-- Users: ...0a admin, ...0b customer.
UPDATE public.product_variants SET stock_quantity = 20 WHERE id = '30000000-0000-0000-0000-0000000000a3';
CREATE TEMP TABLE t_admin (k text PRIMARY KEY, id uuid);
GRANT ALL ON t_admin TO authenticated;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
DO $$
DECLARE
  addr jsonb := '{"country":"US","recipient_name":"Jane Doe","phone":"+12125550123","email":"jane@example.com","address_line":"350 5th Ave","city":"New York","region":"NY","postal_code":"10118"}';
  cable jsonb := '{"variant_id":"30000000-0000-0000-0000-0000000000a3","quantity":2}';
BEGIN
  INSERT INTO t_admin VALUES ('a', public.place_order('k-admin-00001', jsonb_build_array(cable), addr, 'card')),
                             ('b', public.place_order('k-admin-00002', jsonb_build_array(cable), addr, 'card')),
                             ('c', public.place_order('k-admin-00003', jsonb_build_array(cable), addr, 'card'));
  BEGIN PERFORM public.admin_fulfil_order((SELECT id FROM t_admin WHERE k = 'a'), 'shipped', 'TRACK1234'); RAISE EXCEPTION 'FAIL T160: customer shipped an order';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Unauthorized' THEN RAISE; END IF; END;
  BEGIN PERFORM public.admin_refund_order((SELECT id FROM t_admin WHERE k = 'a'), 'x', true); RAISE EXCEPTION 'FAIL T160: customer refunded an order';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Unauthorized' THEN RAISE; END IF; END;
  BEGIN PERFORM public.admin_note_order((SELECT id FROM t_admin WHERE k = 'a'), 'x'); RAISE EXCEPTION 'FAIL T160: customer wrote a note';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Unauthorized' THEN RAISE; END IF; END;
  RAISE NOTICE 'PASS T160 customers cannot fulfil, refund or annotate orders';
END $$;
RESET ROLE;
SET ROLE anon;
DO $$ BEGIN
  BEGIN PERFORM public.admin_fulfil_order(gen_random_uuid(), 'shipped'); RAISE EXCEPTION 'FAIL T160: visitor called admin routine';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T160 visitors cannot call admin order routines'; END;
END $$;
RESET ROLE;

-- Order c is treated as a real (not store-made) order: shipping it needs a tracking number.
UPDATE public.orders SET is_simulated = false WHERE id = (SELECT id FROM t_admin WHERE k = 'c');

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$
DECLARE a uuid := (SELECT id FROM t_admin WHERE k = 'a'); b uuid := (SELECT id FROM t_admin WHERE k = 'b'); c uuid := (SELECT id FROM t_admin WHERE k = 'c');
  o record; stock_before integer; amt bigint;
BEGIN
  IF (SELECT status FROM public.orders WHERE id = a) <> 'confirmed' THEN RAISE EXCEPTION 'FAIL T161: setup status %', (SELECT status FROM public.orders WHERE id = a); END IF;
  -- Ship straight from confirmed without a number: a tracking number is generated; the skipped step is recorded.
  PERFORM public.admin_fulfil_order(a, 'shipped');
  SELECT * INTO o FROM public.orders WHERE id = a;
  IF o.status <> 'shipped' OR o.tracking_number IS NULL OR o.tracking_number NOT LIKE 'HC%' THEN RAISE EXCEPTION 'FAIL T161: %', row_to_json(o); END IF;
  IF (SELECT count(*) FROM public.order_events WHERE order_id = a AND status = 'processing' AND customer_visible) <> 1 THEN RAISE EXCEPTION 'FAIL T161: skipped step not recorded'; END IF;
  IF (SELECT count(*) FROM public.order_events WHERE order_id = a AND description = 'Shipped. Tracking number ' || o.tracking_number) <> 1 THEN RAISE EXCEPTION 'FAIL T161: shipped event'; END IF;
  PERFORM public.progress_my_orders();
  IF (SELECT status FROM public.orders WHERE id = a) <> 'shipped' THEN RAISE EXCEPTION 'FAIL T161: timeline moved the order backwards'; END IF;
  RAISE NOTICE 'PASS T161 admin ships an order; tracking number assigned; timeline stays forward';

  BEGIN PERFORM public.admin_fulfil_order(a, 'processing'); RAISE EXCEPTION 'FAIL T162: moved backwards';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Orders only move forward' THEN RAISE; END IF; END;
  BEGIN PERFORM public.admin_fulfil_order(b, 'shipped', 'bad;number'); RAISE EXCEPTION 'FAIL T162: bad tracking accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Check the tracking number' THEN RAISE; END IF; END;
  BEGIN PERFORM public.admin_fulfil_order(b, 'cancelled'); RAISE EXCEPTION 'FAIL T162: unknown status accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Unknown status' THEN RAISE; END IF; END;
  BEGIN PERFORM public.admin_fulfil_order(c, 'shipped'); RAISE EXCEPTION 'FAIL T162: real order shipped without tracking';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Add the tracking number' THEN RAISE; END IF; END;
  -- Migration 20261225130000: real orders also need the shipping company.
  BEGIN PERFORM public.admin_fulfil_order(c, 'shipped', '1Z 999 AA1 0123456784'); RAISE EXCEPTION 'FAIL T280: real order shipped without a shipping company';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Choose the shipping company' THEN RAISE; END IF; END;
  BEGIN PERFORM public.admin_fulfil_order(c, 'shipped', '1Z 999 AA1 0123456784', 'pigeon'); RAISE EXCEPTION 'FAIL T280: unknown shipping company accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Choose the shipping company' THEN RAISE; END IF; END;
  RAISE NOTICE 'PASS T280 shipping a real order needs UPS, USPS, FedEx or DHL';
  PERFORM public.admin_fulfil_order(c, 'shipped', '1Z 999 AA1 0123456784', 'UPS');
  IF (SELECT tracking_number FROM public.orders WHERE id = c) <> '1Z 999 AA1 0123456784' THEN RAISE EXCEPTION 'FAIL T162: tracking not saved'; END IF;
  IF (SELECT carrier FROM public.orders WHERE id = c) IS DISTINCT FROM 'ups' THEN RAISE EXCEPTION 'FAIL T281: carrier not saved'; END IF;
  IF (SELECT count(*) FROM public.order_events WHERE order_id = c AND description = 'Shipped with UPS. Tracking number 1Z 999 AA1 0123456784') <> 1 THEN RAISE EXCEPTION 'FAIL T281: shipped update does not name the company'; END IF;
  RAISE NOTICE 'PASS T281 the shipping company is saved and named in the shipped update';
  PERFORM public.admin_fulfil_order(c, 'shipped', NULL, 'fedex');
  IF (SELECT carrier FROM public.orders WHERE id = c) IS DISTINCT FROM 'fedex' OR (SELECT tracking_number FROM public.orders WHERE id = c) <> '1Z 999 AA1 0123456784' THEN RAISE EXCEPTION 'FAIL T282: correction'; END IF;
  RAISE NOTICE 'PASS T282 an admin can correct the shipping company of a shipped order';
  RAISE NOTICE 'PASS T162 forward only, tracking checked, real orders need the carrier number';

  BEGIN PERFORM public.admin_refund_order(b, 'Changed mind', true); RAISE EXCEPTION 'FAIL T163: refunded an unshipped order';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Cancel this order instead' THEN RAISE; END IF; END;
  PERFORM public.admin_fulfil_order(a, 'delivered');
  IF (SELECT status FROM public.orders WHERE id = a) <> 'delivered' THEN RAISE EXCEPTION 'FAIL T163: not delivered'; END IF;
  BEGIN PERFORM public.admin_refund_order(a, '  ', true); RAISE EXCEPTION 'FAIL T163: refund without reason';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Add a short reason' THEN RAISE; END IF; END;
  stock_before := (SELECT stock_quantity FROM public.product_variants WHERE id = '30000000-0000-0000-0000-0000000000a3');
  amt := public.admin_refund_order(a, 'Returned unopened', true);
  IF amt <> (SELECT amount_pesewas FROM public.payment_transactions WHERE order_id = a AND transaction_type = 'payment') THEN RAISE EXCEPTION 'FAIL T163: amount %', amt; END IF;
  IF (SELECT count(*) FROM public.payment_transactions WHERE order_id = a AND transaction_type = 'refund' AND status = 'succeeded' AND currency = 'USD') <> 1 THEN RAISE EXCEPTION 'FAIL T163: refund row'; END IF;
  IF (SELECT stock_quantity FROM public.product_variants WHERE id = '30000000-0000-0000-0000-0000000000a3') <> stock_before + 2 THEN RAISE EXCEPTION 'FAIL T163: stock not returned'; END IF;
  IF (SELECT count(*) FROM public.inventory_movements WHERE reference_id = a AND movement_type = 'return') <> 1 THEN RAISE EXCEPTION 'FAIL T163: movement'; END IF;
  IF (SELECT count(*) FROM public.order_events WHERE order_id = a AND description LIKE 'Refund reason:%' AND NOT customer_visible) <> 1 THEN RAISE EXCEPTION 'FAIL T163: reason should be internal'; END IF;
  BEGIN PERFORM public.admin_refund_order(a, 'Again', true); RAISE EXCEPTION 'FAIL T163: refunded twice';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Already refunded' THEN RAISE; END IF; END;
  RAISE NOTICE 'PASS T163 delivered orders refund once, with reason kept internal and optional restock';

  PERFORM public.admin_note_order(b, 'Customer asked for a gift note');
  IF (SELECT count(*) FROM public.order_events WHERE order_id = b AND description = 'Customer asked for a gift note' AND NOT customer_visible) <> 1 THEN RAISE EXCEPTION 'FAIL T164: note'; END IF;
  BEGIN PERFORM public.admin_note_order(b, ''); RAISE EXCEPTION 'FAIL T164: empty note';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Notes are 1 to 500 characters' THEN RAISE; END IF; END;
  RAISE NOTICE 'PASS T164 internal notes, hidden from customers';
END $$;
RESET ROLE;

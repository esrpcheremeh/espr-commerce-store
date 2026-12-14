-- Assertions for 20261214120000_stripe_checkout.
-- Users ...f1 (buyer) and ...f2 (someone else). Product "Stripe Cable" $12.99, 10 in stock.
INSERT INTO auth.users(id, email, email_confirmed_at) VALUES
  ('00000000-0000-0000-0000-0000000000f1', 'f1@example.com', now()),
  ('00000000-0000-0000-0000-0000000000f2', 'f2@example.com', now());
INSERT INTO public.profiles(id, full_name) VALUES
  ('00000000-0000-0000-0000-0000000000f1', 'Pat Buyer'), ('00000000-0000-0000-0000-0000000000f2', 'Other Person')
ON CONFLICT (id) DO UPDATE SET full_name = excluded.full_name;
INSERT INTO public.products(id, category_id, name, slug, status) VALUES
  ('20000000-0000-0000-0000-0000000000f1', '10000000-0000-0000-0000-000000000001', 'Stripe Cable', 'stripe-cable', 'draft');
INSERT INTO public.product_images(product_id, storage_path, is_primary) VALUES ('20000000-0000-0000-0000-0000000000f1', 'https://example.test/c.webp', true);
UPDATE public.products SET status = 'active' WHERE id = '20000000-0000-0000-0000-0000000000f1';
INSERT INTO public.product_variants(id, product_id, sku, name, price_pesewas, currency, stock_quantity, is_active, attributes) VALUES
  ('30000000-0000-0000-0000-0000000000f1', '20000000-0000-0000-0000-0000000000f1', 'ST-CABLE', '6 ft', 1299, 'USD', 10, true, '{}');

CREATE TEMP TABLE t_addr AS SELECT '{"country":"US","recipient_name":"Pat Buyer","phone":"+12155550123","address_line":"1500 Market St","city":"Philadelphia","region":"PA","postal_code":"19102"}'::jsonb AS a,
  '[{"variant_id":"30000000-0000-0000-0000-0000000000f1","quantity":2}]'::jsonb AS items;
GRANT SELECT ON t_addr TO PUBLIC;

-- Only the store's server may call the Stripe routines.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000f1', false);
DO $$ BEGIN
  BEGIN PERFORM public.espr_place_stripe_order('00000000-0000-0000-0000-0000000000f1', 'k-stripe-x1', (SELECT items FROM t_addr), (SELECT a FROM t_addr), false);
    RAISE EXCEPTION 'FAIL T120: customer placed a Stripe order directly';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM public.espr_confirm_stripe_payment('pi_123456789', 1, 'usd'); RAISE EXCEPTION 'FAIL T120: customer confirmed a payment';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM public.espr_cancel_paid_order(gen_random_uuid(), '00000000-0000-0000-0000-0000000000f1', 're_123456789'); RAISE EXCEPTION 'FAIL T120: customer recorded a refund';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM public.espr_expire_unpaid_orders(interval '1 day'); RAISE EXCEPTION 'FAIL T120: customer expired orders';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  RAISE NOTICE 'PASS T120 customers cannot place, confirm, refund or expire Stripe orders directly';
END $$;
RESET ROLE;
SET ROLE anon;
DO $$ BEGIN
  BEGIN PERFORM public.espr_attach_stripe_intent(gen_random_uuid(), 'pi_123456789'); RAISE EXCEPTION 'FAIL T120: visitor attached a payment';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T120 visitors cannot link payments'; END;
END $$;
RESET ROLE;

SET ROLE service_role;
DO $$
DECLARE r record; r2 record; o record; v_status text;
BEGIN
  -- $12.99 x 2 = 2598 to Pennsylvania: under $35 so $5.99 shipping, no tax: 3197.
  SELECT * INTO r FROM public.espr_place_stripe_order('00000000-0000-0000-0000-0000000000f1', 'k-stripe-0001', (SELECT items FROM t_addr), (SELECT a FROM t_addr), true);
  IF r.status <> 'pending' OR r.total <> 3197 OR r.currency <> 'USD' OR r.provider <> 'stripe' OR r.intent_id IS NOT NULL THEN RAISE EXCEPTION 'FAIL T121: %', row_to_json(r); END IF;
  SELECT * INTO o FROM public.orders WHERE id = r.order_id;
  IF NOT o.is_simulated OR o.user_id <> '00000000-0000-0000-0000-0000000000f1' THEN RAISE EXCEPTION 'FAIL T121: order %', row_to_json(o); END IF;
  IF (SELECT stock_quantity FROM public.product_variants WHERE id = '30000000-0000-0000-0000-0000000000f1') <> 8 THEN RAISE EXCEPTION 'FAIL T121: stock not held'; END IF;
  IF (SELECT count(*) FROM public.payment_transactions WHERE order_id = r.order_id AND provider = 'stripe' AND status = 'pending' AND amount_pesewas = 3197) <> 1 THEN RAISE EXCEPTION 'FAIL T121: payment row'; END IF;
  IF (SELECT count(*) FROM public.order_events WHERE order_id = r.order_id AND status = 'pending') <> 1 THEN RAISE EXCEPTION 'FAIL T121: event'; END IF;
  SELECT * INTO r2 FROM public.espr_place_stripe_order('00000000-0000-0000-0000-0000000000f1', 'k-stripe-0001', (SELECT items FROM t_addr), (SELECT a FROM t_addr), true);
  IF r2.order_id <> r.order_id THEN RAISE EXCEPTION 'FAIL T121: replay made a second order'; END IF;
  BEGIN PERFORM public.espr_place_stripe_order('00000000-0000-0000-0000-0000000000f2', 'k-stripe-0001', (SELECT items FROM t_addr), (SELECT a FROM t_addr), true);
    RAISE EXCEPTION 'FAIL T121: another user reused the checkout';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Conflicting checkout' THEN RAISE; END IF; END;
  BEGIN PERFORM public.espr_place_stripe_order('00000000-0000-0000-0000-0000000000f1', 'k-stripe-gh01', (SELECT items FROM t_addr), '{"recipient_name":"A"}', true);
    RAISE EXCEPTION 'FAIL T121: Stripe order outside the US';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Invalid payment method' THEN RAISE; END IF; END;
  RAISE NOTICE 'PASS T121 Stripe order starts pending with a pending card payment, stock held; replays return the same order';

  BEGIN PERFORM public.espr_attach_stripe_intent(r.order_id, 'not-an-intent'); RAISE EXCEPTION 'FAIL T122: bad reference attached';
  EXCEPTION WHEN raise_exception THEN NULL; END;
  PERFORM public.espr_attach_stripe_intent(r.order_id, 'pi_TEST0001abc');
  PERFORM public.espr_attach_stripe_intent(r.order_id, 'pi_TEST0001abc');
  BEGIN PERFORM public.espr_attach_stripe_intent(r.order_id, 'pi_OTHER0001abc'); RAISE EXCEPTION 'FAIL T122: second intent attached';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Payment cannot be linked' THEN RAISE; END IF; END;
  RAISE NOTICE 'PASS T122 one PaymentIntent per order';

  IF public.espr_confirm_stripe_payment('pi_TEST0001abc', 100, 'usd') <> 'mismatch' THEN RAISE EXCEPTION 'FAIL T123: wrong amount accepted'; END IF;
  IF public.espr_confirm_stripe_payment('pi_TEST0001abc', 3197, 'eur') <> 'mismatch' THEN RAISE EXCEPTION 'FAIL T123: wrong currency accepted'; END IF;
  IF (SELECT status FROM public.orders WHERE id = r.order_id) <> 'pending' THEN RAISE EXCEPTION 'FAIL T123: mismatch changed the order'; END IF;
  IF public.espr_confirm_stripe_payment('pi_UNKNOWN0001', 3197, 'usd') <> 'unknown' THEN RAISE EXCEPTION 'FAIL T123: unknown intent'; END IF;
  v_status := public.espr_confirm_stripe_payment('pi_TEST0001abc', 3197, 'usd');
  IF v_status <> 'confirmed' THEN RAISE EXCEPTION 'FAIL T123: %', v_status; END IF;
  IF (SELECT status FROM public.orders WHERE id = r.order_id) <> 'confirmed'
     OR (SELECT count(*) FROM public.payment_transactions WHERE order_id = r.order_id AND status = 'succeeded' AND confirmed_at IS NOT NULL) <> 1
     OR (SELECT count(*) FROM public.order_events WHERE order_id = r.order_id AND status = 'confirmed') <> 1 THEN RAISE EXCEPTION 'FAIL T123: not confirmed'; END IF;
  IF public.espr_confirm_stripe_payment('pi_TEST0001abc', 3197, 'usd') <> 'already' THEN RAISE EXCEPTION 'FAIL T123: repeat'; END IF;
  IF (SELECT count(*) FROM public.order_events WHERE order_id = r.order_id AND status = 'confirmed') <> 1 THEN RAISE EXCEPTION 'FAIL T123: duplicate event'; END IF;
  RAISE NOTICE 'PASS T123 payment confirmed only for the exact amount and currency, once';
END $$;
RESET ROLE;

-- The buyer cannot cancel a card-paid order directly: the server refunds at Stripe first.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000f1', false);
DO $$ BEGIN
  BEGIN PERFORM public.cancel_my_order((SELECT id FROM public.orders WHERE checkout_key = 'k-stripe-0001')); RAISE EXCEPTION 'FAIL T124: cancelled without refund';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Paid by card: cancel through the store' THEN RAISE; END IF; END;
  IF (SELECT count(*) FROM public.order_events WHERE order_id = (SELECT id FROM public.orders WHERE checkout_key = 'k-stripe-0001')) <> 2 THEN
    RAISE EXCEPTION 'FAIL T124: buyer cannot read the order timeline'; END IF;
END $$;
RESET ROLE;
SET ROLE service_role;
DO $$
DECLARE v_id uuid := (SELECT id FROM public.orders WHERE checkout_key = 'k-stripe-0001');
BEGIN
  BEGIN PERFORM public.espr_cancel_paid_order(v_id, '00000000-0000-0000-0000-0000000000f2', 're_TEST0001abc'); RAISE EXCEPTION 'FAIL T124: someone else cancelled';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Order not found' THEN RAISE; END IF; END;
  PERFORM public.espr_cancel_paid_order(v_id, '00000000-0000-0000-0000-0000000000f1', 're_TEST0001abc');
  PERFORM public.espr_cancel_paid_order(v_id, '00000000-0000-0000-0000-0000000000f1', 're_TEST0001abc');
  IF (SELECT status FROM public.orders WHERE id = v_id) <> 'cancelled' THEN RAISE EXCEPTION 'FAIL T124: not cancelled'; END IF;
  IF (SELECT stock_quantity FROM public.product_variants WHERE id = '30000000-0000-0000-0000-0000000000f1') <> 10 THEN RAISE EXCEPTION 'FAIL T124: not restocked'; END IF;
  IF (SELECT count(*) FROM public.payment_transactions WHERE order_id = v_id AND transaction_type = 'refund' AND provider_reference = 're_TEST0001abc' AND amount_pesewas = 3197) <> 1 THEN
    RAISE EXCEPTION 'FAIL T124: refund not recorded once'; END IF;
  RAISE NOTICE 'PASS T124 card-paid orders are cancelled by the server with the Stripe refund recorded once and stock returned';

  -- Unpaid order left for 2 days: cancelled, stock released; a late payment is refunded.
  PERFORM public.espr_place_stripe_order('00000000-0000-0000-0000-0000000000f1', 'k-stripe-0002', (SELECT items FROM t_addr), (SELECT a FROM t_addr), true);
  v_id := (SELECT id FROM public.orders WHERE checkout_key = 'k-stripe-0002');
  PERFORM public.espr_attach_stripe_intent(v_id, 'pi_TEST0002abc');
  IF (SELECT count(*) FROM public.espr_expire_unpaid_orders(interval '1 day')) <> 0 THEN RAISE EXCEPTION 'FAIL T125: fresh order expired'; END IF;
  UPDATE public.orders SET created_at = now() - interval '2 days' WHERE id = v_id;
  IF (SELECT intent_id FROM public.espr_expire_unpaid_orders(interval '1 day')) <> 'pi_TEST0002abc' THEN RAISE EXCEPTION 'FAIL T125: not expired'; END IF;
  IF (SELECT status FROM public.orders WHERE id = v_id) <> 'cancelled' OR (SELECT stock_quantity FROM public.product_variants WHERE id = '30000000-0000-0000-0000-0000000000f1') <> 10 THEN
    RAISE EXCEPTION 'FAIL T125: expiry did not release stock'; END IF;
  IF public.espr_confirm_stripe_payment('pi_TEST0002abc', 3197, 'usd') <> 'refund' THEN RAISE EXCEPTION 'FAIL T125: late payment not flagged for refund'; END IF;
  PERFORM public.espr_record_stripe_refund(v_id, 're_TEST0002abc');
  IF public.espr_confirm_stripe_payment('pi_TEST0002abc', 3197, 'usd') <> 'already' THEN RAISE EXCEPTION 'FAIL T125: refund repeated'; END IF;
  RAISE NOTICE 'PASS T125 unpaid orders expire and release stock; a late payment is refunded once';

  -- Paid test order for the shipment timeline (confirmed 11 minutes ago).
  PERFORM public.espr_place_stripe_order('00000000-0000-0000-0000-0000000000f1', 'k-stripe-0003', (SELECT items FROM t_addr), (SELECT a FROM t_addr), true);
  v_id := (SELECT id FROM public.orders WHERE checkout_key = 'k-stripe-0003');
  PERFORM public.espr_attach_stripe_intent(v_id, 'pi_TEST0003abc');
  PERFORM public.espr_confirm_stripe_payment('pi_TEST0003abc', 3197, 'usd');
  UPDATE public.order_events SET created_at = now() - interval '11 minutes' WHERE order_id = v_id;
  -- Live-mode orders are not moved by the test clock.
  PERFORM public.espr_place_stripe_order('00000000-0000-0000-0000-0000000000f1', 'k-stripe-0004', '[{"variant_id":"30000000-0000-0000-0000-0000000000f1","quantity":1}]', (SELECT a FROM t_addr), false);
  v_id := (SELECT id FROM public.orders WHERE checkout_key = 'k-stripe-0004');
  PERFORM public.espr_attach_stripe_intent(v_id, 'pi_LIVE0004abc');
  PERFORM public.espr_confirm_stripe_payment('pi_LIVE0004abc', (SELECT total_pesewas FROM public.orders WHERE id = v_id), 'usd');
  UPDATE public.order_events SET created_at = now() - interval '11 minutes' WHERE order_id = v_id;
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000f1', false);
DO $$
DECLARE o record; v_live text;
BEGIN
  PERFORM public.progress_my_orders();
  PERFORM public.progress_my_orders();
  SELECT * INTO o FROM public.orders WHERE checkout_key = 'k-stripe-0003';
  IF o.status <> 'delivered' OR o.tracking_number !~ '^HC[0-9A-F]{12}$' THEN RAISE EXCEPTION 'FAIL T126: %', row_to_json(o); END IF;
  IF (SELECT string_agg(description, ' | ' ORDER BY created_at, status) FROM public.order_events WHERE order_id = o.id AND status IN ('processing','shipped','delivered'))
     <> 'Being prepared at our warehouse | Shipped. Tracking number ' || o.tracking_number || ' | In transit to Philadelphia, PA | Out for delivery in Philadelphia, PA | Delivered' THEN
    RAISE EXCEPTION 'FAIL T126: timeline %', (SELECT string_agg(description, ' | ' ORDER BY created_at) FROM public.order_events WHERE order_id = o.id);
  END IF;
  SELECT status INTO v_live FROM public.orders WHERE checkout_key = 'k-stripe-0004';
  IF v_live <> 'confirmed' THEN RAISE EXCEPTION 'FAIL T126: live order moved by test clock'; END IF;
  RAISE NOTICE 'PASS T126 test orders follow the shipment timeline with a tracking number, once; live orders do not';
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '', false);

DELETE FROM public.inventory_movements WHERE reference_id IN (SELECT id FROM public.orders WHERE checkout_key LIKE 'k-stripe-%');
DELETE FROM public.payment_transactions WHERE order_id IN (SELECT id FROM public.orders WHERE checkout_key LIKE 'k-stripe-%') AND transaction_type = 'refund';
DELETE FROM public.payment_transactions WHERE order_id IN (SELECT id FROM public.orders WHERE checkout_key LIKE 'k-stripe-%');
DELETE FROM public.order_events WHERE order_id IN (SELECT id FROM public.orders WHERE checkout_key LIKE 'k-stripe-%');
DELETE FROM public.order_items WHERE order_id IN (SELECT id FROM public.orders WHERE checkout_key LIKE 'k-stripe-%');
DELETE FROM public.orders WHERE checkout_key LIKE 'k-stripe-%';
DROP TABLE t_addr;

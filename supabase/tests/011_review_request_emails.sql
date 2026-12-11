-- Assertions for 20261211150000_review_request_emails.
-- Users: ...e1 eligible customer, ...e2 opted out, ...e3 simulated order only, ...e4 guest session,
-- ...e5 unconfirmed email, ...e6 delivered only yesterday. Product ...01 "Live" is active (SKU1).
INSERT INTO auth.users(id, email, email_confirmed_at, is_anonymous) VALUES
  ('00000000-0000-0000-0000-0000000000e1', 'e1@example.com', now(), false),
  ('00000000-0000-0000-0000-0000000000e2', 'e2@example.com', now(), false),
  ('00000000-0000-0000-0000-0000000000e3', 'e3@example.com', now(), false),
  ('00000000-0000-0000-0000-0000000000e4', NULL, NULL, true),
  ('00000000-0000-0000-0000-0000000000e5', 'e5@example.com', NULL, false),
  ('00000000-0000-0000-0000-0000000000e6', 'e6@example.com', now(), false);
INSERT INTO public.profiles(id, full_name) VALUES
  ('00000000-0000-0000-0000-0000000000e1', 'Ama Mensah'), ('00000000-0000-0000-0000-0000000000e2', 'Opted Out'),
  ('00000000-0000-0000-0000-0000000000e3', 'Sim'), ('00000000-0000-0000-0000-0000000000e4', 'Guest'),
  ('00000000-0000-0000-0000-0000000000e5', 'Unconfirmed'), ('00000000-0000-0000-0000-0000000000e6', 'Recent')
ON CONFLICT (id) DO UPDATE SET full_name = excluded.full_name;
UPDATE public.profiles SET review_emails_opt_out_at = now() WHERE id = '00000000-0000-0000-0000-0000000000e2';

WITH o AS (
  INSERT INTO public.orders(user_id, checkout_key, status, subtotal_pesewas, delivery_address, is_simulated)
  SELECT u, 'ck-rr-' || right(u::text, 2), 'delivered', 1000, '{}', u = '00000000-0000-0000-0000-0000000000e3'
  FROM unnest(ARRAY['00000000-0000-0000-0000-0000000000e1','00000000-0000-0000-0000-0000000000e2','00000000-0000-0000-0000-0000000000e3',
                    '00000000-0000-0000-0000-0000000000e4','00000000-0000-0000-0000-0000000000e5','00000000-0000-0000-0000-0000000000e6']::uuid[]) u
  RETURNING id, user_id
), items AS (
  INSERT INTO public.order_items(order_id, variant_id, product_name, variant_name, sku, quantity, unit_price_pesewas)
  SELECT id, '30000000-0000-0000-0000-000000000001', 'Live', 'Default', 'SKU1', 2, 500 FROM o RETURNING order_id
)
INSERT INTO public.order_events(order_id, status, description, customer_visible, created_at)
SELECT id, 'delivered', 'Delivered', true,
       CASE WHEN user_id = '00000000-0000-0000-0000-0000000000e6' THEN now() - interval '1 day' ELSE now() - interval '10 days' END
FROM o;

-- Nobody but the server's email job may call the routines.
SET ROLE anon;
DO $$ BEGIN
  BEGIN PERFORM public.espr_review_requests_due(interval '5 days', interval '60 days', 20); RAISE EXCEPTION 'FAIL T110: anon listed due requests';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T110 visitors cannot list review requests'; END;
  BEGIN PERFORM public.espr_opt_out_review_emails('00000000-0000-0000-0000-0000000000e1'); RAISE EXCEPTION 'FAIL T110: anon opted someone out';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T110 visitors cannot unsubscribe anyone directly'; END;
END $$;
RESET ROLE;
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);
DO $$ BEGIN
  BEGIN PERFORM public.espr_claim_review_request((SELECT id FROM public.orders WHERE checkout_key = 'ck-rr-e1')); RAISE EXCEPTION 'FAIL T111: customer claimed';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T111 customers cannot call the email job routines'; END;
  BEGIN UPDATE public.orders SET review_requested_at = now() WHERE checkout_key = 'ck-rr-e1'; RAISE EXCEPTION 'FAIL T111: customer wrote review_requested_at';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T111 customers cannot change review_requested_at'; END;
  BEGIN UPDATE public.profiles SET review_emails_opt_out_at = now() WHERE id = '00000000-0000-0000-0000-0000000000e1'; RAISE EXCEPTION 'FAIL T111: customer wrote opt-out column';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T111 the opt-out is recorded only through the unsubscribe link'; END;
END $$;
RESET ROLE;

SET ROLE service_role;
DO $$
DECLARE r record; n integer; e1 uuid := (SELECT id FROM public.orders WHERE checkout_key = 'ck-rr-e1');
BEGIN
  SELECT count(*) INTO n FROM public.espr_review_requests_due(interval '5 days', interval '60 days', 20);
  SELECT * INTO r FROM public.espr_review_requests_due(interval '5 days', interval '60 days', 20);
  IF n <> 1 OR r.email <> 'e1@example.com' OR r.full_name <> 'Ama Mensah' OR r.items <> '[{"name": "Live", "slug": "live"}]'::jsonb THEN
    RAISE EXCEPTION 'FAIL T112: % rows, first %', n, row_to_json(r);
  END IF;
  RAISE NOTICE 'PASS T112 only real delivered orders of confirmed, subscribed customers, 5+ days after delivery, are due';
  IF (SELECT count(*) FROM public.espr_review_requests_due(interval '5 days', interval '7 days', 20)) <> 0 THEN RAISE EXCEPTION 'FAIL T113: old order still due'; END IF;
  RAISE NOTICE 'PASS T113 orders delivered longer ago than the window are not emailed';
  IF NOT public.espr_claim_review_request(e1) THEN RAISE EXCEPTION 'FAIL T114: first claim failed'; END IF;
  IF public.espr_claim_review_request(e1) THEN RAISE EXCEPTION 'FAIL T114: claimed twice'; END IF;
  IF (SELECT count(*) FROM public.espr_review_requests_due(interval '5 days', interval '60 days', 20)) <> 0 THEN RAISE EXCEPTION 'FAIL T114: claimed order still due'; END IF;
  IF public.espr_claim_review_request((SELECT id FROM public.orders WHERE checkout_key = 'ck-rr-e3')) THEN RAISE EXCEPTION 'FAIL T114: simulated order claimed'; END IF;
  RAISE NOTICE 'PASS T114 each order is requested at most once; simulated orders never';
  PERFORM public.espr_release_review_request(e1);
  IF (SELECT count(*) FROM public.espr_review_requests_due(interval '5 days', interval '60 days', 20)) <> 1 THEN RAISE EXCEPTION 'FAIL T115: released order not due'; END IF;
  RAISE NOTICE 'PASS T115 a failed send is released and retried';
  PERFORM public.espr_opt_out_review_emails('00000000-0000-0000-0000-0000000000e1');
  IF (SELECT count(*) FROM public.espr_review_requests_due(interval '5 days', interval '60 days', 20)) <> 0 THEN RAISE EXCEPTION 'FAIL T116: opted-out customer still due'; END IF;
  RAISE NOTICE 'PASS T116 an unsubscribed customer gets no more requests';
END $$;
RESET ROLE;

-- An order whose products the customer has already reviewed is due with no items (the job skips it).
UPDATE public.profiles SET review_emails_opt_out_at = NULL WHERE id = '00000000-0000-0000-0000-0000000000e1';
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);
SELECT set_config('request.jwt.claims', '', false);
INSERT INTO public.product_reviews(product_id, rating, title, body, author_name)
VALUES ('20000000-0000-0000-0000-000000000001', 5, 'Great', 'Works really well every day.', 'Ama M.');
RESET ROLE;
SET ROLE service_role;
DO $$ BEGIN
  IF (SELECT items FROM public.espr_review_requests_due(interval '5 days', interval '60 days', 20)) <> '[]'::jsonb THEN RAISE EXCEPTION 'FAIL T117: reviewed product still asked'; END IF;
  RAISE NOTICE 'PASS T117 products the customer already reviewed are not asked about again';
END $$;
RESET ROLE;

DELETE FROM public.product_reviews;
DELETE FROM public.order_events WHERE order_id IN (SELECT id FROM public.orders WHERE checkout_key LIKE 'ck-rr-%');
DELETE FROM public.order_items WHERE order_id IN (SELECT id FROM public.orders WHERE checkout_key LIKE 'ck-rr-%');
DELETE FROM public.orders WHERE checkout_key LIKE 'ck-rr-%';

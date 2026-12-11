-- Assertions for 20261211140000_product_reviews.
-- Users: ...0a admin, ...0b customer B, ...0c customer C, ...0d customer D (new, has a real delivered order).
-- Product ...01 "Live" is active, ...02 "Draft" is not.
INSERT INTO auth.users(id, raw_user_meta_data) VALUES ('00000000-0000-0000-0000-00000000000d', '{"full_name":"Test Customer D"}');
WITH o AS (
  INSERT INTO public.orders(user_id, checkout_key, status, subtotal_pesewas, delivery_address, is_simulated)
  VALUES ('00000000-0000-0000-0000-00000000000d', 'ck-d-review', 'delivered', 1000, '{}', false) RETURNING id
)
INSERT INTO public.order_items(order_id, variant_id, product_name, variant_name, sku, quantity, unit_price_pesewas)
SELECT id, '30000000-0000-0000-0000-000000000001', 'Live', 'Default', 'SKU1', 1, 1000 FROM o;

SET ROLE anon;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.product_reviews) <> 0 THEN RAISE EXCEPTION 'FAIL T90: unexpected reviews'; END IF;
  BEGIN INSERT INTO public.product_reviews(product_id, rating, title, body, author_name)
        VALUES ('20000000-0000-0000-0000-000000000001', 5, 'Great', 'Works really well.', 'Anon');
        RAISE EXCEPTION 'FAIL T90: anon wrote a review';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T90 visitors can read reviews but cannot write one'; END;
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
DO $$
DECLARE r record;
BEGIN
  INSERT INTO public.product_reviews(product_id, rating, title, body, author_name)
  VALUES ('20000000-0000-0000-0000-000000000001', 4, '  Good value  ', 'Does what it says on the box.', 'Ama B.');
  SELECT * INTO r FROM public.product_reviews WHERE product_id = '20000000-0000-0000-0000-000000000001';
  IF r.user_id <> '00000000-0000-0000-0000-00000000000b' OR r.verified_purchase OR r.is_hidden OR r.title <> 'Good value' THEN
    RAISE EXCEPTION 'FAIL T91: %', row_to_json(r);
  END IF;
  RAISE NOTICE 'PASS T91 a signed-in customer posts a review; it is published at once and owned by them';
  BEGIN INSERT INTO public.product_reviews(product_id, rating, title, body, author_name, verified_purchase)
        VALUES ('20000000-0000-0000-0000-000000000001', 5, 'Fake', 'Pretending to be verified.', 'X', true);
        RAISE EXCEPTION 'FAIL T91: client set verified_purchase';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T91 customers cannot mark themselves as verified buyers'; END;
  BEGIN INSERT INTO public.product_reviews(product_id, rating, title, body, author_name)
        VALUES ('20000000-0000-0000-0000-000000000001', 5, 'Again', 'A second review of the same item.', 'Ama B.');
        RAISE EXCEPTION 'FAIL T92: second review accepted';
  EXCEPTION WHEN unique_violation THEN RAISE NOTICE 'PASS T92 one review per customer per product'; END;
  BEGIN INSERT INTO public.product_reviews(product_id, rating, title, body, author_name)
        VALUES ('20000000-0000-0000-0000-000000000002', 5, 'Draft', 'Reviewing an unpublished product.', 'Ama B.');
        RAISE EXCEPTION 'FAIL T94: draft product reviewed';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T94 only published products can be reviewed'; END;
  BEGIN INSERT INTO public.product_reviews(product_id, rating, title, body, author_name)
        VALUES ('20000000-0000-0000-0000-000000000001', 6, 'Too high', 'Six stars is not a rating.', 'Ama B.');
        RAISE EXCEPTION 'FAIL T94: rating 6 accepted';
  EXCEPTION WHEN check_violation THEN RAISE NOTICE 'PASS T94 ratings are 1 to 5 stars'; END;
  UPDATE public.product_reviews SET rating = 5, is_hidden = true WHERE product_id = '20000000-0000-0000-0000-000000000001';
  SELECT * INTO r FROM public.product_reviews WHERE product_id = '20000000-0000-0000-0000-000000000001';
  IF r.rating <> 5 OR r.is_hidden THEN RAISE EXCEPTION 'FAIL T95: %', row_to_json(r); END IF;
  RAISE NOTICE 'PASS T95 customers edit their own review but cannot change its visibility';
END $$;

-- A guest checkout session (anonymous sign-in) is not an account.
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
SELECT set_config('request.jwt.claims', '{"is_anonymous":true}', false);
DO $$ BEGIN
  BEGIN INSERT INTO public.product_reviews(product_id, rating, title, body, author_name)
        VALUES ('20000000-0000-0000-0000-000000000001', 1, 'Guest', 'Written from a guest session.', 'Guest');
        RAISE EXCEPTION 'FAIL T93: guest session reviewed';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T93 guest checkout sessions cannot review'; END;
END $$;
SELECT set_config('request.jwt.claims', '', false);

-- Customer C cannot touch B's review.
DO $$
DECLARE n integer;
BEGIN
  UPDATE public.product_reviews SET rating = 1, title = 'Changed by C' WHERE author_name = 'Ama B.';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL T95: C edited B''s review'; END IF;
  DELETE FROM public.product_reviews WHERE author_name = 'Ama B.';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL T95: C deleted B''s review'; END IF;
  RAISE NOTICE 'PASS T95 customers cannot edit or delete other customers'' reviews';
END $$;

-- Customer D bought and received the product (real, not simulated): verified purchase.
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000d', false);
DO $$ BEGIN
  INSERT INTO public.product_reviews(product_id, rating, title, body, author_name)
  VALUES ('20000000-0000-0000-0000-000000000001', 2, 'Stopped working', 'Worked for a week, then stopped.', 'Kofi D.');
  IF NOT (SELECT verified_purchase FROM public.product_reviews WHERE author_name = 'Kofi D.') THEN RAISE EXCEPTION 'FAIL T96: not verified'; END IF;
  IF (SELECT verified_purchase FROM public.product_reviews WHERE author_name = 'Ama B.') THEN RAISE EXCEPTION 'FAIL T96: simulated order counted'; END IF;
  RAISE NOTICE 'PASS T96 verified purchase comes from a delivered real order; simulated orders do not count';
END $$;
RESET ROLE;

SET ROLE anon;
DO $$ BEGIN
  IF (SELECT review_count FROM public.v_product_ratings WHERE product_id = '20000000-0000-0000-0000-000000000001') <> 2
     OR (SELECT average_rating FROM public.v_product_ratings WHERE product_id = '20000000-0000-0000-0000-000000000001') <> 3.5 THEN
    RAISE EXCEPTION 'FAIL T99: rating summary wrong';
  END IF;
  RAISE NOTICE 'PASS T99 card rating: 2 reviews, average 3.5';
  BEGIN PERFORM user_id FROM public.product_reviews; RAISE EXCEPTION 'FAIL T98: visitors can see reviewer ids';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T98 visitors cannot see who wrote a review'; END;
END $$;
RESET ROLE;

-- Admin hides D's review; cannot rewrite it.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$ BEGIN
  UPDATE public.product_reviews SET is_hidden = true, title = 'Edited by admin', rating = 5 WHERE author_name = 'Kofi D.';
  IF (SELECT row(is_hidden, title, rating)::text FROM public.product_reviews WHERE author_name = 'Kofi D.') <> '(t,"Stopped working",2)' THEN
    RAISE EXCEPTION 'FAIL T97: %', (SELECT row(is_hidden, title, rating)::text FROM public.product_reviews WHERE author_name = 'Kofi D.');
  END IF;
  RAISE NOTICE 'PASS T97 admins hide a review but cannot change what the customer wrote';
END $$;
RESET ROLE;

SET ROLE anon;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.product_reviews) <> 1 OR (SELECT review_count FROM public.v_product_ratings) <> 1 THEN
    RAISE EXCEPTION 'FAIL T97: hidden review still public';
  END IF;
  RAISE NOTICE 'PASS T97 hidden reviews leave the page and the card rating';
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000d', false);
DO $$
DECLARE n integer;
BEGIN
  IF (SELECT count(*) FROM public.product_reviews WHERE author_name = 'Kofi D.') <> 1 THEN RAISE EXCEPTION 'FAIL T97: author cannot see own hidden review'; END IF;
  UPDATE public.product_reviews SET is_hidden = false WHERE author_name = 'Kofi D.';
  IF NOT (SELECT is_hidden FROM public.product_reviews WHERE author_name = 'Kofi D.') THEN RAISE EXCEPTION 'FAIL T97: author unhid review'; END IF;
  DELETE FROM public.product_reviews WHERE author_name = 'Kofi D.';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 1 THEN RAISE EXCEPTION 'FAIL T100: own review not deleted'; END IF;
  RAISE NOTICE 'PASS T100 customers see and delete their own review, and cannot unhide it';
END $$;
RESET ROLE;

DELETE FROM public.product_reviews;
DELETE FROM public.order_items WHERE order_id IN (SELECT id FROM public.orders WHERE checkout_key = 'ck-d-review');
DELETE FROM public.orders WHERE checkout_key = 'ck-d-review';

-- Assertions for 20261225120000_example_reviews.
-- Product ...01 "Live" is active. Users: ...0a admin, ...0c customer C.
DELETE FROM public.product_reviews;

-- Database owner (no API session) writes an example review.
INSERT INTO public.product_reviews(product_id, rating, title, body, author_name, is_example, created_at)
VALUES ('20000000-0000-0000-0000-000000000001', 5, ' Great TV ', 'Sharp picture and easy setup.', 'Jordan M.', true, now() - interval '30 days');
DO $$ DECLARE r record; BEGIN
  SELECT * INTO r FROM public.product_reviews WHERE is_example;
  IF r.user_id IS NOT NULL OR r.verified_purchase OR r.title <> 'Great TV' OR r.created_at > now() - interval '29 days' THEN
    RAISE EXCEPTION 'FAIL T270: %', row_to_json(r);
  END IF;
  RAISE NOTICE 'PASS T270 the database owner writes an example review with no reviewer account, never verified';
  BEGIN INSERT INTO public.product_reviews(product_id, rating, title, body, author_name) VALUES ('20000000-0000-0000-0000-000000000001', 5, 'No owner', 'A review with no reviewer.', 'Nobody');
        RAISE EXCEPTION 'FAIL T271: review with no account and not an example';
  EXCEPTION WHEN check_violation THEN RAISE NOTICE 'PASS T271 a non-example review always has a reviewer account'; END;
END $$;

SET ROLE anon;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.product_reviews WHERE is_example) <> 1 THEN RAISE EXCEPTION 'FAIL T272: visitors cannot see the example review'; END IF;
  IF (SELECT review_count FROM public.v_product_ratings WHERE product_id = '20000000-0000-0000-0000-000000000001') <> 1 THEN RAISE EXCEPTION 'FAIL T272: rating not counted'; END IF;
  RAISE NOTICE 'PASS T272 visitors see example reviews and they count in the rating';
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
DO $$ DECLARE v uuid; BEGIN
  BEGIN INSERT INTO public.product_reviews(product_id, rating, title, body, author_name, is_example)
        VALUES ('20000000-0000-0000-0000-000000000001', 4, 'Mine', 'My own honest review here.', 'C.', true);
        RAISE EXCEPTION 'FAIL T273: customer wrote is_example';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T273 a customer cannot mark their review as an example'; END;
  INSERT INTO public.product_reviews(product_id, rating, title, body, author_name)
  VALUES ('20000000-0000-0000-0000-000000000001', 4, 'Mine', 'My own honest review here.', 'C.') RETURNING id INTO v;
  IF (SELECT is_example FROM public.product_reviews WHERE id = v) THEN RAISE EXCEPTION 'FAIL T274: customer review flagged'; END IF;
  BEGIN UPDATE public.product_reviews SET is_example = true WHERE id = v;
        RAISE EXCEPTION 'FAIL T274: customer flipped is_example';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T274 a customer cannot turn their review into an example later'; END;
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$ DECLARE r jsonb; BEGIN
  r := public.remove_starter_data();
  IF (r->>'example_reviews_removed')::int <> 1 THEN RAISE EXCEPTION 'FAIL T275: %', r; END IF;
  IF EXISTS (SELECT 1 FROM public.product_reviews WHERE is_example) THEN RAISE EXCEPTION 'FAIL T275: example left'; END IF;
  IF (SELECT count(*) FROM public.product_reviews WHERE user_id = '00000000-0000-0000-0000-00000000000c') <> 1 THEN RAISE EXCEPTION 'FAIL T275: customer review removed'; END IF;
  RAISE NOTICE 'PASS T275 removing starter data deletes example reviews and keeps customer reviews';
END $$;
RESET ROLE;
DELETE FROM public.product_reviews;

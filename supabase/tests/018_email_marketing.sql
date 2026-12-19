-- Assertions for 20261219120000_email_marketing. Users: ...0a admin, ...0b and ...0c customers.
CREATE TEMP TABLE t_mail (k text PRIMARY KEY, id uuid);
GRANT ALL ON t_mail TO authenticated, service_role;

SET ROLE anon;
DO $$ BEGIN
  BEGIN PERFORM public.save_email_consent('a@example.com', '', 'newsletter', NULL, true); RAISE EXCEPTION 'FAIL T180: visitor without session signed up';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T180 a session is needed to sign up'; END;
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
DO $$
DECLARE c record;
BEGIN
  PERFORM public.save_email_consent('  Jane.Doe@Example.COM ', 'Jane', 'newsletter', NULL, true);
  -- Customers cannot read the list, even their own row.
  IF (SELECT count(*) FROM public.marketing_contacts) <> 0 THEN RAISE EXCEPTION 'FAIL T181: customer can read contacts'; END IF;
  BEGIN PERFORM public.save_email_consent('not-an-email', '', 'newsletter', NULL, true); RAISE EXCEPTION 'FAIL T182: bad email accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Invalid email' THEN RAISE; END IF; END;
  BEGIN PERFORM public.save_email_consent('x@example.com', '', 'deals', NULL, true); RAISE EXCEPTION 'FAIL T182: WhatsApp source used for email';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Invalid source' THEN RAISE; END IF; END;
  PERFORM public.save_email_consent('jane.doe@example.com', '', 'checkout', '[{"name":"55\" Smart TV","quantity":1,"price":1},{"name":"","quantity":3}]', true);
  PERFORM public.save_email_consent('b1@example.com', '', 'newsletter', NULL, true);
  PERFORM public.save_email_consent('b2@example.com', '', 'newsletter', NULL, true);
  PERFORM public.save_email_consent('b3@example.com', '', 'newsletter', NULL, true);
  BEGIN PERFORM public.save_email_consent('b4@example.com', '', 'newsletter', NULL, true); RAISE EXCEPTION 'FAIL T183: abuse guard';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Too many sign-ups' THEN RAISE; END IF; END;
  RAISE NOTICE 'PASS T181-T183 sign-up saved, list private, email and source checked, abuse guard';
END $$;
RESET ROLE;

DO $$
DECLARE c record;
BEGIN
  SELECT * INTO c FROM public.marketing_contacts WHERE email = 'jane.doe@example.com';
  IF c IS NULL OR c.phone IS NOT NULL OR c.name <> 'Jane' OR c.source <> 'checkout' OR c.checkout_started_at IS NULL THEN RAISE EXCEPTION 'FAIL T184: %', row_to_json(c); END IF;
  IF c.cart_summary <> '[{"name":"55\" Smart TV","quantity":1}]'::jsonb THEN RAISE EXCEPTION 'FAIL T184: cart %', c.cart_summary; END IF;
  INSERT INTO t_mail VALUES ('jane', c.id);
  BEGIN INSERT INTO public.marketing_contacts (source) VALUES ('newsletter'); RAISE EXCEPTION 'FAIL T184: contact with no phone or email';
  EXCEPTION WHEN check_violation THEN NULL; END;
  RAISE NOTICE 'PASS T184 email stored lowercased, cart summary without prices, contact must be reachable';
END $$;

-- Withdrawing from the same session.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
SELECT public.save_email_consent('b1@example.com', '', 'newsletter', NULL, false);
RESET ROLE;
DO $$ BEGIN
  IF (SELECT unsubscribed_at FROM public.marketing_contacts WHERE email = 'b1@example.com') IS NULL THEN RAISE EXCEPTION 'FAIL T185: not withdrawn'; END IF;
  RAISE NOTICE 'PASS T185 un-ticking withdraws consent';
END $$;

-- Signed unsubscribe link: store server only.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
DO $$ BEGIN
  BEGIN PERFORM public.espr_unsubscribe_marketing((SELECT id FROM t_mail WHERE k = 'jane')); RAISE EXCEPTION 'FAIL T186: customer unsubscribed someone';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  RAISE NOTICE 'PASS T186 customers cannot call the unsubscribe routine';
END $$;
RESET ROLE;
SET ROLE service_role;
DO $$ BEGIN
  IF NOT public.espr_unsubscribe_marketing((SELECT id FROM t_mail WHERE k = 'jane')) THEN RAISE EXCEPTION 'FAIL T186: not found'; END IF;
  IF public.espr_unsubscribe_marketing(gen_random_uuid()) THEN RAISE EXCEPTION 'FAIL T186: unknown id'; END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
  IF (SELECT unsubscribed_at FROM public.marketing_contacts WHERE email = 'jane.doe@example.com') IS NULL THEN RAISE EXCEPTION 'FAIL T186: still subscribed'; END IF;
  RAISE NOTICE 'PASS T186 signed links unsubscribe through the store server';
END $$;

-- Admin reads the list; WhatsApp sign-ups still work.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
SELECT public.save_marketing_consent('+12125550123', 'Sam', 'deals', NULL, true);
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$ BEGIN
  IF (SELECT count(*) FROM public.marketing_contacts WHERE email IS NOT NULL) < 4 OR (SELECT count(*) FROM public.marketing_contacts WHERE phone = '+12125550123') <> 1 THEN RAISE EXCEPTION 'FAIL T187: admin list'; END IF;
  RAISE NOTICE 'PASS T187 admins see email and WhatsApp contacts';
END $$;
RESET ROLE;

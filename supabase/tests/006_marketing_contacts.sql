-- Assertions for 20261207120000_marketing_contacts.
-- Users: ...0a admin, ...0b customer B, ...0c customer C.
SET ROLE anon;
DO $$ BEGIN
  BEGIN PERFORM public.save_marketing_consent('0241234567', 'Ama', 'deals', NULL, true); RAISE EXCEPTION 'FAIL T50: anon saved consent';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T50 visitors without a session cannot write'; END;
  BEGIN PERFORM 1 FROM public.marketing_contacts; RAISE EXCEPTION 'FAIL T50: anon read the list';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T50 visitors cannot read the list'; END;
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
DO $$ BEGIN
  PERFORM public.save_marketing_consent('024 123 4567', 'Ama Mensah', 'checkout', '[{"name":"Smart Watch","quantity":2,"price":1},{"bad":1},"x"]', true);
  IF (SELECT count(*) FROM public.marketing_contacts) <> 0 THEN RAISE EXCEPTION 'FAIL T51: customer can read the list'; END IF;
  RAISE NOTICE 'PASS T51 customers can sign up but cannot read the list';
  BEGIN PERFORM public.save_marketing_consent('12345', NULL, 'deals', NULL, true); RAISE EXCEPTION 'FAIL T52: bad phone';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Invalid phone' THEN RAISE; END IF; RAISE NOTICE 'PASS T52 phone numbers are validated'; END;
  BEGIN UPDATE public.marketing_contacts SET phone = '+233200000000'; RAISE EXCEPTION 'FAIL T53: direct update';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T53 no direct edits by customers'; END;
  BEGIN INSERT INTO public.marketing_contacts(phone, source) VALUES ('+233200000001', 'deals'); RAISE EXCEPTION 'FAIL T53: direct insert';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  PERFORM public.save_marketing_consent('+233201111111', NULL, 'deals', NULL, true);
  PERFORM public.save_marketing_consent('+233202222222', NULL, 'deals', NULL, true);
  BEGIN PERFORM public.save_marketing_consent('+233203333333', NULL, 'deals', NULL, true); RAISE EXCEPTION 'FAIL T54: no limit';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Too many sign-ups' THEN RAISE; END IF; RAISE NOTICE 'PASS T54 one session can sign up at most 3 numbers'; END;
  PERFORM public.save_marketing_consent('+233202222222', NULL, 'deals', NULL, false);
END $$;
RESET ROLE;

DO $$
DECLARE r record;
BEGIN
  SELECT * INTO r FROM public.marketing_contacts WHERE phone = '+233241234567';
  IF NOT FOUND THEN RAISE EXCEPTION 'FAIL T55: local number not normalised'; END IF;
  IF r.cart_summary <> '[{"name":"Smart Watch","quantity":2}]'::jsonb OR r.checkout_started_at IS NULL THEN RAISE EXCEPTION 'FAIL T55: cart %', r.cart_summary; END IF;
  IF (SELECT unsubscribed_at FROM public.marketing_contacts WHERE phone = '+233202222222') IS NULL THEN RAISE EXCEPTION 'FAIL T56: opt-out not saved'; END IF;
  RAISE NOTICE 'PASS T55 Ghana number normalised, cart kept as names and quantities only';
  RAISE NOTICE 'PASS T56 un-ticking withdraws consent';
END $$;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$ BEGIN
  IF (SELECT count(*) FROM public.marketing_contacts) <> 3 THEN RAISE EXCEPTION 'FAIL T57: admin cannot read the list'; END IF;
  UPDATE public.marketing_contacts SET last_contacted_at = now(), updated_at = now() WHERE phone = '+233241234567';
  BEGIN UPDATE public.marketing_contacts SET phone = '+233209999999' WHERE phone = '+233241234567'; RAISE EXCEPTION 'FAIL T57: admin changed phone';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  RAISE NOTICE 'PASS T57 admins read the list and mark messages sent, nothing else';
END $$;
RESET ROLE;
DELETE FROM public.marketing_contacts;

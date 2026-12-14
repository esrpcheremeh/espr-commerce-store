-- Assertions for 20261215090000_us_order_email.
DO $$
DECLARE v jsonb;
    base jsonb := '{"country":"US","recipient_name":"Pat Buyer","phone":"+12155550123","address_line":"1500 Market St","city":"Philadelphia","region":"PA","postal_code":"19102"}';
BEGIN
  v := private.espr_us_address(base || '{"email":"  Pat.Buyer@Example.COM "}');
  IF v->>'email' IS DISTINCT FROM 'pat.buyer@example.com' THEN RAISE EXCEPTION 'FAIL T130: email not stored lowercased (%).', v->>'email'; END IF;
  RAISE NOTICE 'PASS T130 email kept with the address, lowercased';

  v := private.espr_us_address(base);
  IF v ? 'email' THEN RAISE EXCEPTION 'FAIL T131: email invented'; END IF;
  v := private.espr_us_address(base || '{"email":""}');
  IF v ? 'email' THEN RAISE EXCEPTION 'FAIL T131: empty email stored'; END IF;
  RAISE NOTICE 'PASS T131 email optional for existing callers';

  BEGIN PERFORM private.espr_us_address(base || '{"email":"not-an-email"}'); RAISE EXCEPTION 'FAIL T132: invalid email accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Invalid address' THEN RAISE; END IF; END;
  BEGIN PERFORM private.espr_us_address(base || jsonb_build_object('email', repeat('a', 250) || '@x.com')); RAISE EXCEPTION 'FAIL T132: overlong email accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Invalid address' THEN RAISE; END IF; END;
  RAISE NOTICE 'PASS T132 invalid or overlong email refused';

  v := private.espr_us_address(base || '{"email":"pat@example.com","is_admin":true,"note":"x"}');
  IF v ? 'is_admin' OR v ? 'note' THEN RAISE EXCEPTION 'FAIL T133: unexpected keys kept'; END IF;
  RAISE NOTICE 'PASS T133 only known address fields are stored';
END $$;

-- Still private: customers cannot call the helper directly.
SET ROLE authenticated;
DO $$ BEGIN
  BEGIN PERFORM private.espr_us_address('{}'); RAISE EXCEPTION 'FAIL T134: helper callable by customers';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  RAISE NOTICE 'PASS T134 address helper not callable by customers';
END $$;
RESET ROLE;

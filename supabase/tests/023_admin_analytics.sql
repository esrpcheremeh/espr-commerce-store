-- Assertions for 20261223130000_admin_analytics. 022 left a paid New York order for customer d1.
SET ROLE anon;
DO $$ BEGIN
  BEGIN PERFORM * FROM public.admin_sales_by_state(current_date - 1, current_date + 1); RAISE EXCEPTION 'FAIL T230: visitor read sales by state';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM * FROM public.admin_fulfilment_stats(current_date - 1, current_date + 1); RAISE EXCEPTION 'FAIL T230: visitor read fulfilment';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM * FROM public.admin_customer_sales(current_date - 1, current_date + 1); RAISE EXCEPTION 'FAIL T230: visitor read customers';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  RAISE NOTICE 'PASS T230 visitors cannot read analytics';
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', false);
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.admin_sales_by_state(current_date - 2, current_date + 2))
     OR EXISTS (SELECT 1 FROM public.admin_fulfilment_stats(current_date - 2, current_date + 2))
     OR EXISTS (SELECT 1 FROM public.admin_customer_sales(current_date - 2, current_date + 2))
  THEN RAISE EXCEPTION 'FAIL T231: a customer saw analytics'; END IF;
  RAISE NOTICE 'PASS T231 customers get no analytics';
END $$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$
DECLARE s record; f record; c record; period record;
BEGIN
  SELECT * INTO period FROM public.admin_sales_period(current_date - 2, current_date + 2);
  SELECT * INTO s FROM public.admin_sales_by_state(current_date - 2, current_date + 2) WHERE state = 'NY';
  IF s.paid_orders IS NULL OR s.paid_orders < 1 OR s.order_value_pesewas <= 0 THEN RAISE EXCEPTION 'FAIL T232: New York missing'; END IF;
  RAISE NOTICE 'PASS T232 sales by state';

  SELECT * INTO f FROM public.admin_fulfilment_stats(current_date - 2, current_date + 2);
  IF f.paid_orders <> period.paid_orders THEN RAISE EXCEPTION 'FAIL T233: fulfilment counts % paid orders, period %', f.paid_orders, period.paid_orders; END IF;
  IF f.confirmed + f.processing + f.shipped + f.delivered + f.cancelled > f.paid_orders THEN RAISE EXCEPTION 'FAIL T233: statuses exceed orders'; END IF;
  RAISE NOTICE 'PASS T233 fulfilment figures agree with the period';

  SELECT * INTO c FROM public.admin_customer_sales(current_date - 2, current_date + 2, 50) WHERE user_id = '00000000-0000-0000-0000-0000000000d1';
  IF c.paid_orders < 1 OR NOT c.is_new THEN RAISE EXCEPTION 'FAIL T234: new customer d1 missing'; END IF;
  IF (SELECT count(*) FROM public.admin_customer_sales(current_date - 2, current_date + 2, 1)) > 1 THEN RAISE EXCEPTION 'FAIL T234: limit ignored'; END IF;
  RAISE NOTICE 'PASS T234 top customers, new in period';
END $$;
RESET ROLE;

-- Assertions for 20261223120000_admin_command_centre. After 021, users a, b and c all hold admin roles,
-- so a plain customer d1 is added here.
INSERT INTO auth.users(id, raw_user_meta_data) VALUES ('00000000-0000-0000-0000-0000000000d1', '{"full_name":"Test Customer D1"}');
SET ROLE anon;
DO $$ BEGIN
  BEGIN PERFORM * FROM public.admin_sales_period(current_date - 1, current_date + 1); RAISE EXCEPTION 'FAIL T220: visitor read period figures';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM * FROM public.admin_product_sales(current_date - 1, current_date + 1); RAISE EXCEPTION 'FAIL T220: visitor read product sales';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM * FROM public.admin_category_sales(current_date - 1, current_date + 1); RAISE EXCEPTION 'FAIL T220: visitor read category sales';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  RAISE NOTICE 'PASS T220 visitors cannot read dashboard figures';
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', false);
-- A paid order (two cables) so the period has known sales.
SELECT public.place_order('k-dash-000001', '[{"variant_id":"30000000-0000-0000-0000-0000000000a3","quantity":2}]',
  '{"country":"US","recipient_name":"Jane Doe","phone":"+12125550123","address_line":"350 5th Ave","city":"New York","region":"NY","postal_code":"10118"}', 'card');
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.admin_sales_period(current_date - 1, current_date + 1))
     OR EXISTS (SELECT 1 FROM public.admin_product_sales(current_date - 1, current_date + 1))
     OR EXISTS (SELECT 1 FROM public.admin_category_sales(current_date - 1, current_date + 1))
  THEN RAISE EXCEPTION 'FAIL T221: a customer saw dashboard figures'; END IF;
  RAISE NOTICE 'PASS T221 customers get no dashboard figures';
END $$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$
DECLARE
  p record;
  d_net numeric; d_orders bigint;
  units bigint; cat_units bigint;
BEGIN
  SELECT * INTO p FROM public.admin_sales_period(current_date - 2, current_date + 2);
  SELECT COALESCE(sum(net_collections_pesewas), 0), COALESCE(sum(paid_order_count), 0) INTO d_net, d_orders
    FROM public.v_daily_sales WHERE sales_date BETWEEN current_date - 2 AND current_date + 2;
  IF p.net_collections_pesewas IS DISTINCT FROM d_net THEN RAISE EXCEPTION 'FAIL T222: net % differs from daily sales %', p.net_collections_pesewas, d_net; END IF;
  IF p.gross_collections_pesewas - p.refunds_pesewas <> p.net_collections_pesewas THEN RAISE EXCEPTION 'FAIL T222: net is not gross minus refunds'; END IF;
  IF p.paid_orders < 1 OR p.items_sold < 2 OR p.paid_orders > d_orders THEN RAISE EXCEPTION 'FAIL T222: paid orders % vs daily %', p.paid_orders, d_orders; END IF;
  IF p.customers_who_bought <> p.new_customers + p.returning_customers THEN RAISE EXCEPTION 'FAIL T222: new + returning <> customers'; END IF;
  IF p.average_order_value_pesewas <= 0 THEN RAISE EXCEPTION 'FAIL T222: no average order value'; END IF;
  RAISE NOTICE 'PASS T222 period figures agree with daily sales';

  SELECT COALESCE(sum(units_sold), 0) INTO units FROM public.admin_product_sales(current_date - 2, current_date + 2);
  SELECT COALESCE(sum(units_sold), 0) INTO cat_units FROM public.admin_category_sales(current_date - 2, current_date + 2);
  IF units <> p.items_sold OR cat_units <> p.items_sold THEN RAISE EXCEPTION 'FAIL T223: units % / % vs items sold %', units, cat_units, p.items_sold; END IF;
  RAISE NOTICE 'PASS T223 product and category units add up to items sold';

  SELECT * INTO p FROM public.admin_sales_period(DATE '2001-01-01', DATE '2001-01-31');
  IF p.paid_orders <> 0 OR p.net_collections_pesewas <> 0 OR p.customers_who_bought <> 0 OR p.items_sold <> 0 THEN RAISE EXCEPTION 'FAIL T224: empty period not empty'; END IF;
  RAISE NOTICE 'PASS T224 an empty period returns zeros';
END $$;
RESET ROLE;

DO $$ BEGIN
  IF pg_get_viewdef('public.v_daily_sales'::regclass) NOT LIKE '%America/New_York%' OR pg_get_viewdef('public.v_daily_sales'::regclass) LIKE '%Accra%' THEN
    RAISE EXCEPTION 'FAIL T225: daily sales not on US Eastern business days'; END IF;
  IF NOT (SELECT array_agg(reloptions) FROM pg_class WHERE oid = 'public.v_daily_sales'::regclass)::text LIKE '%security_invoker=true%' THEN
    RAISE EXCEPTION 'FAIL T225: daily sales lost security_invoker'; END IF;
  IF (SELECT count(*) FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public'
      AND tablename IN ('products', 'product_reviews', 'marketing_contacts')) <> 3 THEN RAISE EXCEPTION 'FAIL T225: live updates missing'; END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname IN ('admin_sales_period', 'admin_product_sales', 'admin_category_sales') AND prosecdef) THEN
    RAISE EXCEPTION 'FAIL T225: dashboard functions must be security invoker'; END IF;
  RAISE NOTICE 'PASS T225 US business days, invoker functions and live updates';
END $$;

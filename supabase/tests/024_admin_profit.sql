-- Assertions for 20261223140000_admin_profit. 022 left a paid order (2 x variant ...a3) for customer d1.
-- Record a cost as admin a, then place a second paid order so its line captures the cost.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
INSERT INTO public.variant_costs (variant_id, unit_cost_pesewas) VALUES ('30000000-0000-0000-0000-0000000000a3', 1000);
INSERT INTO public.variant_costs (variant_id, unit_cost_pesewas) VALUES ('30000000-0000-0000-0000-0000000000a3', 1200);
RESET ROLE;

SET ROLE anon;
DO $$ BEGIN
  BEGIN PERFORM 1 FROM public.variant_costs; RAISE EXCEPTION 'FAIL T240: visitor read costs';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM 1 FROM public.order_item_costs; RAISE EXCEPTION 'FAIL T240: visitor read line costs';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM * FROM public.admin_profit_period(current_date - 1, current_date + 1); RAISE EXCEPTION 'FAIL T240: visitor read profit';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  RAISE NOTICE 'PASS T240 visitors cannot read costs or profit';
END $$;
RESET ROLE;

-- Customer d1 places and pays a second order through the normal checkout path.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', false);
DO $$
DECLARE before_count int;
BEGIN
  IF EXISTS (SELECT 1 FROM public.variant_costs) OR EXISTS (SELECT 1 FROM public.order_item_costs) THEN RAISE EXCEPTION 'FAIL T241: a customer saw costs'; END IF;
  BEGIN INSERT INTO public.variant_costs (variant_id, unit_cost_pesewas) VALUES ('30000000-0000-0000-0000-0000000000a3', 1); RAISE EXCEPTION 'FAIL T241: a customer set a cost';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  IF EXISTS (SELECT 1 FROM public.admin_profit_period(current_date - 2, current_date + 2)) THEN RAISE EXCEPTION 'FAIL T241: a customer saw profit'; END IF;
  RAISE NOTICE 'PASS T241 customers cannot see or set costs';
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', false);
SELECT public.place_order('k-profit-000001', '[{"variant_id":"30000000-0000-0000-0000-0000000000a3","quantity":1}]',
  '{"country":"US","recipient_name":"Jane Doe","phone":"+12125550123","address_line":"350 5th Ave","city":"New York","region":"NY","postal_code":"10118"}', 'card');

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$
DECLARE new_line record; old_line record; p record; pp record;
BEGIN
  SELECT i.id, i.line_total_pesewas, c.unit_cost_pesewas INTO new_line
    FROM public.order_items i JOIN public.orders o ON o.id = i.order_id LEFT JOIN public.order_item_costs c ON c.order_item_id = i.id
    WHERE o.checkout_key = 'k-profit-000001';
  IF new_line.unit_cost_pesewas IS DISTINCT FROM 1200 THEN RAISE EXCEPTION 'FAIL T242: new line captured %, expected the latest cost 1200', new_line.unit_cost_pesewas; END IF;
  SELECT c.unit_cost_pesewas INTO old_line
    FROM public.order_items i JOIN public.orders o ON o.id = i.order_id LEFT JOIN public.order_item_costs c ON c.order_item_id = i.id
    WHERE o.checkout_key = 'k-dash-000001';
  IF old_line.unit_cost_pesewas IS NOT NULL THEN RAISE EXCEPTION 'FAIL T242: an earlier line gained a cost'; END IF;
  RAISE NOTICE 'PASS T242 order lines capture the cost at the time of sale';

  SELECT * INTO p FROM public.admin_profit_period(current_date - 2, current_date + 2);
  IF p.costed_lines < 1 OR p.lines <= p.costed_lines THEN RAISE EXCEPTION 'FAIL T243: coverage % of %', p.costed_lines, p.lines; END IF;
  IF p.cost_pesewas <> 1200 OR p.gross_profit_pesewas <> p.costed_merchandise_pesewas - p.cost_pesewas THEN RAISE EXCEPTION 'FAIL T243: cost % profit %', p.cost_pesewas, p.gross_profit_pesewas; END IF;
  IF p.costed_merchandise_pesewas <> new_line.line_total_pesewas THEN RAISE EXCEPTION 'FAIL T243: profit counts lines without a cost'; END IF;
  SELECT * INTO pp FROM public.admin_product_profit(current_date - 2, current_date + 2) LIMIT 1;
  IF pp.units_sold <> 1 OR pp.gross_profit_pesewas <> p.gross_profit_pesewas THEN RAISE EXCEPTION 'FAIL T243: product profit disagrees'; END IF;
  RAISE NOTICE 'PASS T243 profit only from lines with a recorded cost';

  BEGIN UPDATE public.variant_costs SET unit_cost_pesewas = 1; RAISE EXCEPTION 'FAIL T244: a cost was rewritten';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN DELETE FROM public.variant_costs; RAISE EXCEPTION 'FAIL T244: cost history was deleted';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN INSERT INTO public.variant_costs (variant_id, unit_cost_pesewas, set_by) VALUES ('30000000-0000-0000-0000-0000000000a3', 5, '00000000-0000-0000-0000-0000000000d1');
    RAISE EXCEPTION 'FAIL T244: a cost was recorded in someone else''s name';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  IF (SELECT count(*) FROM public.variant_costs) <> 2 THEN RAISE EXCEPTION 'FAIL T244: history changed'; END IF;
  RAISE NOTICE 'PASS T244 cost history is append-only and attributed';
END $$;
RESET ROLE;

DO $$ BEGIN
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.variant_costs'::regclass)
     OR NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.order_item_costs'::regclass) THEN RAISE EXCEPTION 'FAIL T245: RLS off'; END IF;
  IF has_table_privilege('anon', 'public.variant_costs', 'select') OR has_table_privilege('anon', 'public.order_item_costs', 'select') THEN RAISE EXCEPTION 'FAIL T245: visitors granted'; END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname IN ('admin_profit_period', 'admin_product_profit', 'espr_capture_item_cost') AND prosecdef) THEN RAISE EXCEPTION 'FAIL T245: definer function'; END IF;
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE tablename IN ('variant_costs', 'order_item_costs')) THEN RAISE EXCEPTION 'FAIL T245: costs published to live updates'; END IF;
  RAISE NOTICE 'PASS T245 admin-only, invoker, not broadcast';
END $$;

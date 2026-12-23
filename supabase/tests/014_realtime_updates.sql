-- Assertions for 20261215100000_realtime_updates, and 20261223120000_admin_command_centre
-- (products, product_reviews and marketing_contacts added; owner-approved 2026-12-23).
DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public'
    AND tablename IN ('orders', 'order_events', 'payment_transactions', 'product_variants');
  IF n <> 4 THEN RAISE EXCEPTION 'FAIL T140: % of 4 tables published', n; END IF;
  RAISE NOTICE 'PASS T140 orders, order_events, payment_transactions and product_variants are published';

  SELECT count(*) INTO n FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public'
    AND tablename NOT IN ('orders', 'order_events', 'payment_transactions', 'product_variants', 'products', 'product_reviews', 'marketing_contacts');
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL T141: % other tables published', n; END IF;
  RAISE NOTICE 'PASS T141 no other table is published (profiles, addresses and carts stay private)';

  SELECT count(*) INTO n FROM pg_class c JOIN pg_namespace s ON s.oid = c.relnamespace
    WHERE s.nspname = 'public' AND c.relname IN ('orders', 'order_events', 'payment_transactions', 'product_variants', 'products', 'product_reviews', 'marketing_contacts') AND NOT c.relrowsecurity;
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL T142: a published table has RLS off'; END IF;
  RAISE NOTICE 'PASS T142 every published table keeps row-level security on';
END $$;

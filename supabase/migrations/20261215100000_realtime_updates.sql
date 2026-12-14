-- Instant updates (HUG_CHOICE_DESIGN_CONSTITUTION.md section 13; owner-approved 2026-12-14):
-- stream row changes for orders, their timeline, payments and product stock to subscribed clients
-- through Supabase Realtime, so order pages and the admin dashboard update without a reload.
-- No new table, column, function or grant. Realtime delivers a row only to subscribers whose
-- existing RLS SELECT policies allow it (customers: their own orders; staff: everything), and the
-- storefront does not subscribe (it uses cached reads and short live checks instead).
DO $$
DECLARE t text;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        RAISE EXCEPTION 'Publication supabase_realtime is missing';
    END IF;
    FOREACH t IN ARRAY ARRAY['orders', 'order_events', 'payment_transactions', 'product_variants'] LOOP
        IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t) THEN
            EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
        END IF;
    END LOOP;
END $$;

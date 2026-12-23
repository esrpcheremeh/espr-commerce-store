-- Admin command centre, step 1 (owner-approved 2026-12-23: changes A, B and C).
-- A. Daily sales (and the monthly and AI views built on it) are grouped by the US business day,
--    America/New_York, instead of Africa/Accra. Same columns, same grants (CREATE OR REPLACE).
-- B. Read-only period figures for the dashboard, for any date range (US business days, inclusive):
--      admin_sales_period(from, to)    collections, refunds, paid orders, average order value,
--                                      customers who bought, new and returning customers, items sold
--      admin_product_sales(from, to)   units and merchandise value per product
--      admin_category_sales(from, to)  units and merchandise value per category
--    SECURITY INVOKER SQL, like the reporting views: they read through the caller's RLS and return
--    nothing unless private.espr_is_admin() is true. No table, column or policy changes.
--    An order counts in a period when its first succeeded payment was confirmed in that period;
--    collections use the same payment rows as v_daily_sales, so the figures agree with the chart.
-- C. Products, reviews and marketing contacts join the Realtime publication so admin pages update when they change.
--    Realtime delivers rows only to subscribers whose existing SELECT policies allow them.
--    (Carts are not added: staff cannot read carts; abandoned checkouts come from marketing_contacts.)

CREATE OR REPLACE VIEW public.v_daily_sales WITH (security_invoker = true) AS
 SELECT sales_date, paid_order_count, gross_collections_pesewas, refunds_pesewas, net_collections_pesewas
   FROM ( SELECT ((t.confirmed_at AT TIME ZONE 'America/New_York'))::date AS sales_date,
            count(DISTINCT t.order_id) FILTER (WHERE t.transaction_type = 'payment') AS paid_order_count,
            COALESCE(sum(t.amount_pesewas) FILTER (WHERE t.transaction_type = 'payment'), 0::numeric) AS gross_collections_pesewas,
            COALESCE(sum(t.amount_pesewas) FILTER (WHERE t.transaction_type = 'refund'), 0::numeric) AS refunds_pesewas,
            sum(CASE WHEN t.transaction_type = 'refund' THEN - t.amount_pesewas ELSE t.amount_pesewas END) AS net_collections_pesewas
           FROM public.payment_transactions t
          WHERE t.status = 'succeeded' AND t.confirmed_at IS NOT NULL
          GROUP BY (((t.confirmed_at AT TIME ZONE 'America/New_York'))::date)) result
  WHERE ( SELECT private.espr_is_admin() AS espr_is_admin);

-- B1. Headline figures for one period.
CREATE FUNCTION public.admin_sales_period(p_from date, p_to date)
RETURNS TABLE (
    gross_collections_pesewas numeric, refunds_pesewas numeric, net_collections_pesewas numeric,
    paid_orders bigint, average_order_value_pesewas numeric,
    customers_who_bought bigint, new_customers bigint, returning_customers bigint, items_sold bigint
)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
    WITH money AS (
        SELECT
            COALESCE(sum(t.amount_pesewas) FILTER (WHERE t.transaction_type = 'payment'), 0) AS gross,
            COALESCE(sum(t.amount_pesewas) FILTER (WHERE t.transaction_type = 'refund'), 0) AS refunds
        FROM public.payment_transactions t
        WHERE t.status = 'succeeded' AND t.confirmed_at IS NOT NULL
          AND (t.confirmed_at AT TIME ZONE 'America/New_York')::date BETWEEN p_from AND p_to
    ),
    first_paid AS (
        SELECT t.order_id, min(t.confirmed_at) AS paid_at
        FROM public.payment_transactions t
        WHERE t.status = 'succeeded' AND t.transaction_type = 'payment' AND t.confirmed_at IS NOT NULL
        GROUP BY t.order_id
    ),
    paid AS (
        SELECT o.id, o.user_id, f.paid_at
        FROM first_paid f JOIN public.orders o ON o.id = f.order_id
    ),
    in_period AS (
        SELECT * FROM paid WHERE (paid_at AT TIME ZONE 'America/New_York')::date BETWEEN p_from AND p_to
    ),
    customer_first AS (
        SELECT user_id, min(paid_at) AS first_at FROM paid WHERE user_id IS NOT NULL GROUP BY user_id
    ),
    buyers AS (
        SELECT DISTINCT p.user_id, (c.first_at AT TIME ZONE 'America/New_York')::date >= p_from AS is_new
        FROM in_period p JOIN customer_first c ON c.user_id = p.user_id
    )
    SELECT
        m.gross, m.refunds, m.gross - m.refunds,
        (SELECT count(*) FROM in_period),
        CASE WHEN (SELECT count(*) FROM in_period) > 0
             THEN round((SELECT COALESCE(sum(o.total_pesewas), 0) FROM public.orders o JOIN in_period p ON p.id = o.id) / (SELECT count(*) FROM in_period))
             ELSE 0 END,
        (SELECT count(*) FROM buyers),
        (SELECT count(*) FROM buyers WHERE is_new),
        (SELECT count(*) FROM buyers WHERE NOT is_new),
        (SELECT COALESCE(sum(i.quantity), 0)::bigint FROM public.order_items i JOIN in_period p ON p.id = i.order_id
           JOIN public.orders o ON o.id = i.order_id WHERE o.status <> 'cancelled')
    FROM money m
    WHERE (SELECT private.espr_is_admin());
$$;

-- B2. Units and merchandise value per product for orders paid in the period (cancelled orders excluded).
CREATE FUNCTION public.admin_product_sales(p_from date, p_to date)
RETURNS TABLE (product_id uuid, product_name text, units_sold bigint, merchandise_value_pesewas numeric)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
    WITH first_paid AS (
        SELECT t.order_id, min(t.confirmed_at) AS paid_at
        FROM public.payment_transactions t
        WHERE t.status = 'succeeded' AND t.transaction_type = 'payment' AND t.confirmed_at IS NOT NULL
        GROUP BY t.order_id
    )
    SELECT v.product_id, COALESCE(max(p.name), max(i.product_name)), sum(i.quantity)::bigint, sum(i.line_total_pesewas)
    FROM first_paid f
    JOIN public.orders o ON o.id = f.order_id AND o.status <> 'cancelled'
    JOIN public.order_items i ON i.order_id = o.id
    LEFT JOIN public.product_variants v ON v.id = i.variant_id
    LEFT JOIN public.products p ON p.id = v.product_id
    WHERE (f.paid_at AT TIME ZONE 'America/New_York')::date BETWEEN p_from AND p_to
      AND (SELECT private.espr_is_admin())
    GROUP BY v.product_id, CASE WHEN v.product_id IS NULL THEN i.product_name END
    ORDER BY 3 DESC, 4 DESC;
$$;

-- B3. The same, per category (products without a category are grouped with a null category).
CREATE FUNCTION public.admin_category_sales(p_from date, p_to date)
RETURNS TABLE (category_id uuid, category_name text, units_sold bigint, merchandise_value_pesewas numeric)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
    WITH first_paid AS (
        SELECT t.order_id, min(t.confirmed_at) AS paid_at
        FROM public.payment_transactions t
        WHERE t.status = 'succeeded' AND t.transaction_type = 'payment' AND t.confirmed_at IS NOT NULL
        GROUP BY t.order_id
    )
    SELECT c.id, max(c.name), sum(i.quantity)::bigint, sum(i.line_total_pesewas)
    FROM first_paid f
    JOIN public.orders o ON o.id = f.order_id AND o.status <> 'cancelled'
    JOIN public.order_items i ON i.order_id = o.id
    LEFT JOIN public.product_variants v ON v.id = i.variant_id
    LEFT JOIN public.products p ON p.id = v.product_id
    LEFT JOIN public.categories c ON c.id = p.category_id
    WHERE (f.paid_at AT TIME ZONE 'America/New_York')::date BETWEEN p_from AND p_to
      AND (SELECT private.espr_is_admin())
    GROUP BY c.id
    ORDER BY 4 DESC;
$$;

REVOKE ALL ON FUNCTION public.admin_sales_period(date, date) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_product_sales(date, date) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_category_sales(date, date) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_sales_period(date, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_product_sales(date, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_category_sales(date, date) TO authenticated;

-- C. Live updates for products and reviews.
DO $$
DECLARE t text;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        RAISE EXCEPTION 'Publication supabase_realtime is missing';
    END IF;
    FOREACH t IN ARRAY ARRAY['products', 'product_reviews', 'marketing_contacts'] LOOP
        IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t) THEN
            EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
        END IF;
    END LOOP;
END $$;

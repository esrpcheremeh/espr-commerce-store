-- Admin command centre, step 2: Analytics (owner-approved 2026-12-23, change B).
-- Read-only figures for a period of US business days (America/New_York), inclusive. An order belongs
-- to the period of its first succeeded payment, as in 20261223120000. SQL SECURITY INVOKER with
-- search_path '': rows come through the caller's RLS and only when private.espr_is_admin() is true.
--   admin_sales_by_state(from, to)        paid orders and order value per US state (delivery address)
--   admin_fulfilment_stats(from, to)      orders by current status; average hours paid -> shipped -> delivered
--   admin_customer_sales(from, to, n)     top customers by order value; whether they are new in the period
-- No table, column, policy or grant changes beyond EXECUTE for authenticated.

CREATE FUNCTION public.admin_sales_by_state(p_from date, p_to date)
RETURNS TABLE (state text, paid_orders bigint, order_value_pesewas numeric)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
    WITH first_paid AS (
        SELECT t.order_id, min(t.confirmed_at) AS paid_at
        FROM public.payment_transactions t
        WHERE t.status = 'succeeded' AND t.transaction_type = 'payment' AND t.confirmed_at IS NOT NULL
        GROUP BY t.order_id
    )
    SELECT NULLIF(upper(btrim(o.delivery_address->>'region')), ''), count(*), sum(o.total_pesewas)
    FROM first_paid f JOIN public.orders o ON o.id = f.order_id AND o.status <> 'cancelled'
    WHERE (f.paid_at AT TIME ZONE 'America/New_York')::date BETWEEN p_from AND p_to
      AND (SELECT private.espr_is_admin())
    GROUP BY 1
    ORDER BY 3 DESC;
$$;

CREATE FUNCTION public.admin_fulfilment_stats(p_from date, p_to date)
RETURNS TABLE (
    paid_orders bigint, confirmed bigint, processing bigint, shipped bigint, delivered bigint, cancelled bigint,
    avg_hours_to_ship numeric, avg_hours_to_deliver numeric
)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
    WITH first_paid AS (
        SELECT t.order_id, min(t.confirmed_at) AS paid_at
        FROM public.payment_transactions t
        WHERE t.status = 'succeeded' AND t.transaction_type = 'payment' AND t.confirmed_at IS NOT NULL
        GROUP BY t.order_id
    ),
    p AS (
        SELECT o.id, o.status, f.paid_at,
            (SELECT min(e.created_at) FROM public.order_events e WHERE e.order_id = o.id AND e.status = 'shipped') AS shipped_at,
            (SELECT min(e.created_at) FROM public.order_events e WHERE e.order_id = o.id AND e.status = 'delivered') AS delivered_at
        FROM first_paid f JOIN public.orders o ON o.id = f.order_id
        WHERE (f.paid_at AT TIME ZONE 'America/New_York')::date BETWEEN p_from AND p_to
    )
    SELECT count(*),
        count(*) FILTER (WHERE status = 'confirmed'), count(*) FILTER (WHERE status = 'processing'),
        count(*) FILTER (WHERE status = 'shipped'), count(*) FILTER (WHERE status = 'delivered'),
        count(*) FILTER (WHERE status = 'cancelled'),
        round((avg(extract(epoch FROM shipped_at - paid_at)) FILTER (WHERE shipped_at >= paid_at) / 3600)::numeric, 1),
        round((avg(extract(epoch FROM delivered_at - shipped_at)) FILTER (WHERE delivered_at >= shipped_at) / 3600)::numeric, 1)
    FROM p
    HAVING (SELECT private.espr_is_admin());
$$;

CREATE FUNCTION public.admin_customer_sales(p_from date, p_to date, p_limit integer DEFAULT 10)
RETURNS TABLE (user_id uuid, paid_orders bigint, order_value_pesewas numeric, first_order_at timestamptz, is_new boolean)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
    WITH first_paid AS (
        SELECT t.order_id, min(t.confirmed_at) AS paid_at
        FROM public.payment_transactions t
        WHERE t.status = 'succeeded' AND t.transaction_type = 'payment' AND t.confirmed_at IS NOT NULL
        GROUP BY t.order_id
    ),
    paid AS (
        SELECT o.id, o.user_id, o.status, o.total_pesewas, f.paid_at
        FROM first_paid f JOIN public.orders o ON o.id = f.order_id
        WHERE o.user_id IS NOT NULL
    ),
    firsts AS (SELECT user_id, min(paid_at) AS first_at FROM paid GROUP BY user_id)
    SELECT p.user_id, count(*), sum(p.total_pesewas) FILTER (WHERE p.status <> 'cancelled'), max(c.first_at),
        (max(c.first_at) AT TIME ZONE 'America/New_York')::date >= p_from
    FROM paid p JOIN firsts c ON c.user_id = p.user_id
    WHERE (p.paid_at AT TIME ZONE 'America/New_York')::date BETWEEN p_from AND p_to
      AND (SELECT private.espr_is_admin())
    GROUP BY p.user_id
    ORDER BY 3 DESC NULLS LAST, 2 DESC
    LIMIT least(greatest(coalesce(p_limit, 10), 1), 100);
$$;

REVOKE ALL ON FUNCTION public.admin_sales_by_state(date, date) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_fulfilment_stats(date, date) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_customer_sales(date, date, integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_sales_by_state(date, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_fulfilment_stats(date, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_customer_sales(date, date, integer) TO authenticated;

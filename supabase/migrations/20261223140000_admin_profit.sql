-- Admin command centre, step 4: profit (owner-approved 2026-12-23, change D as revised: admin-only cost records).
-- Shoppers can read product_variants and customers their own order_items, so costs live in two tables only
-- admins can read:
--   public.variant_costs      append-only cost history per product option (who set it, when). The current
--                             cost is the latest row; nothing is updated or deleted, so history is the audit.
--   public.order_item_costs   the option's cost copied onto each order line when the line is created
--                             (trigger on order_items), so profit uses the cost at the time of sale.
-- Read-only profit functions count lines of paid, not-cancelled orders in the period of their first succeeded
-- payment (as 20261223120000). Profit = line value - cost, only for lines that have a recorded cost.

CREATE TABLE public.variant_costs (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
    unit_cost_pesewas bigint NOT NULL CHECK (unit_cost_pesewas >= 0 AND unit_cost_pesewas < 100000000000),
    set_at timestamptz NOT NULL DEFAULT now(),
    set_by uuid DEFAULT auth.uid()
);
CREATE INDEX variant_costs_latest_idx ON public.variant_costs (variant_id, set_at DESC, id DESC);
ALTER TABLE public.variant_costs ENABLE ROW LEVEL SECURITY;
CREATE POLICY espr_admin_read ON public.variant_costs FOR SELECT TO authenticated USING ((SELECT private.espr_is_admin()));
CREATE POLICY espr_admin_insert ON public.variant_costs FOR INSERT TO authenticated
    WITH CHECK ((SELECT private.espr_is_admin()) AND set_by = (SELECT auth.uid()));
REVOKE ALL ON public.variant_costs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.variant_costs TO authenticated;

CREATE TABLE public.order_item_costs (
    order_item_id uuid PRIMARY KEY REFERENCES public.order_items(id) ON DELETE CASCADE,
    unit_cost_pesewas bigint NOT NULL CHECK (unit_cost_pesewas >= 0),
    recorded_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.order_item_costs ENABLE ROW LEVEL SECURITY;
CREATE POLICY espr_admin_read ON public.order_item_costs FOR SELECT TO authenticated USING ((SELECT private.espr_is_admin()));
CREATE POLICY espr_admin_insert ON public.order_item_costs FOR INSERT TO authenticated WITH CHECK ((SELECT private.espr_is_admin()));
REVOKE ALL ON public.order_item_costs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.order_item_costs TO authenticated;

-- History is never rewritten: UPDATE is refused for everyone, and nobody is granted DELETE
-- (rows go only when their option or order line is deleted, by cascade).
CREATE FUNCTION private.espr_refuse_cost_change() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
    RAISE EXCEPTION 'cost records cannot be changed; record a new cost instead' USING ERRCODE = 'insufficient_privilege';
END $$;
CREATE TRIGGER variant_costs_no_update BEFORE UPDATE ON public.variant_costs FOR EACH ROW EXECUTE FUNCTION private.espr_refuse_cost_change();
CREATE TRIGGER order_item_costs_no_update BEFORE UPDATE ON public.order_item_costs FOR EACH ROW EXECUTE FUNCTION private.espr_refuse_cost_change();

-- Copy the option's current cost onto a new order line. Checkout inserts lines inside the SECURITY DEFINER
-- order routine, so this INVOKER trigger reads costs as that routine's owner; an admin inserting a line
-- directly reads and writes costs through the admin policies above. No cost recorded = no row.
CREATE FUNCTION private.espr_capture_item_cost() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
    INSERT INTO public.order_item_costs (order_item_id, unit_cost_pesewas)
    SELECT NEW.id, c.unit_cost_pesewas
    FROM public.variant_costs c
    WHERE c.variant_id = NEW.variant_id
    ORDER BY c.set_at DESC, c.id DESC
    LIMIT 1;
    RETURN NEW;
END $$;
CREATE TRIGGER order_items_capture_cost AFTER INSERT ON public.order_items FOR EACH ROW EXECUTE FUNCTION private.espr_capture_item_cost();
REVOKE ALL ON FUNCTION private.espr_refuse_cost_change() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.espr_capture_item_cost() FROM PUBLIC;

CREATE FUNCTION public.admin_profit_period(p_from date, p_to date)
RETURNS TABLE (merchandise_pesewas numeric, costed_merchandise_pesewas numeric, cost_pesewas numeric, gross_profit_pesewas numeric, lines bigint, costed_lines bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
    WITH first_paid AS (
        SELECT t.order_id, min(t.confirmed_at) AS paid_at
        FROM public.payment_transactions t
        WHERE t.status = 'succeeded' AND t.transaction_type = 'payment' AND t.confirmed_at IS NOT NULL
        GROUP BY t.order_id
    )
    SELECT coalesce(sum(i.line_total_pesewas), 0),
        coalesce(sum(i.line_total_pesewas) FILTER (WHERE c.order_item_id IS NOT NULL), 0),
        coalesce(sum(c.unit_cost_pesewas * i.quantity), 0),
        coalesce(sum(i.line_total_pesewas - c.unit_cost_pesewas * i.quantity) FILTER (WHERE c.order_item_id IS NOT NULL), 0),
        count(i.id), count(c.order_item_id)
    FROM first_paid f
    JOIN public.orders o ON o.id = f.order_id AND o.status <> 'cancelled'
    JOIN public.order_items i ON i.order_id = o.id
    LEFT JOIN public.order_item_costs c ON c.order_item_id = i.id
    WHERE (f.paid_at AT TIME ZONE 'America/New_York')::date BETWEEN p_from AND p_to
    HAVING (SELECT private.espr_is_admin());
$$;

CREATE FUNCTION public.admin_product_profit(p_from date, p_to date, p_limit integer DEFAULT 10)
RETURNS TABLE (product_id uuid, product_name text, units_sold bigint, merchandise_pesewas numeric, cost_pesewas numeric, gross_profit_pesewas numeric)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
    WITH first_paid AS (
        SELECT t.order_id, min(t.confirmed_at) AS paid_at
        FROM public.payment_transactions t
        WHERE t.status = 'succeeded' AND t.transaction_type = 'payment' AND t.confirmed_at IS NOT NULL
        GROUP BY t.order_id
    )
    SELECT v.product_id, max(i.product_name), sum(i.quantity), sum(i.line_total_pesewas),
        sum(c.unit_cost_pesewas * i.quantity), sum(i.line_total_pesewas - c.unit_cost_pesewas * i.quantity)
    FROM first_paid f
    JOIN public.orders o ON o.id = f.order_id AND o.status <> 'cancelled'
    JOIN public.order_items i ON i.order_id = o.id
    JOIN public.order_item_costs c ON c.order_item_id = i.id
    LEFT JOIN public.product_variants v ON v.id = i.variant_id
    WHERE (f.paid_at AT TIME ZONE 'America/New_York')::date BETWEEN p_from AND p_to
      AND (SELECT private.espr_is_admin())
    GROUP BY v.product_id
    ORDER BY 6 DESC
    LIMIT least(greatest(coalesce(p_limit, 10), 1), 100);
$$;

REVOKE ALL ON FUNCTION public.admin_profit_period(date, date) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_product_profit(date, date, integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_profit_period(date, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_product_profit(date, date, integer) TO authenticated;

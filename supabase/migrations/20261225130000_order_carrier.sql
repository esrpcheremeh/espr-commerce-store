-- APPROVED by owner 2026-12-25 ("Should I add a carrier picker ... with a new carrier field in the database?" "Yes.").
-- The shipping company of an order, chosen by an admin when it ships.
--
--  * orders.carrier: 'ups', 'usps', 'fedex' or 'dhl' (NULL until shipped; simulated orders may stay NULL).
--    Customers read it with their own order (existing table SELECT and RLS); only the admin RPC writes it.
--  * admin_fulfil_order gains p_carrier (default NULL, so existing calls keep working). Shipping a real
--    order needs a shipping company as well as a tracking number; an admin can correct the company of
--    a shipped order by calling it again with the same status. The "Shipped" update names the company.

ALTER TABLE public.orders ADD COLUMN carrier text CHECK (carrier IN ('ups', 'usps', 'fedex', 'dhl'));
COMMENT ON COLUMN public.orders.carrier IS 'Shipping company chosen by an admin when the order ships: ups, usps, fedex or dhl.';

DROP FUNCTION public.admin_fulfil_order(uuid, text, text);
DROP FUNCTION private.espr_admin_fulfil_order(uuid, text, text);

CREATE FUNCTION private.espr_admin_fulfil_order(p_order_id uuid, p_status text, p_tracking text, p_carrier text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_user uuid := auth.uid();
    v_order record;
    v_from integer;
    v_to integer;
    v_tracking text := nullif(btrim(coalesce(p_tracking, '')), '');
    v_place text;
    v_carrier text := nullif(lower(btrim(coalesce(p_carrier, ''))), '');
    v_name text;
BEGIN
    IF v_user IS NULL OR NOT private.espr_is_admin() THEN RAISE EXCEPTION 'Unauthorized'; END IF;
    PERFORM private.espr_progress_orders();
    SELECT id, status, tracking_number, carrier, is_simulated, delivery_address INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
    v_from := array_position(ARRAY['confirmed','processing','shipped','delivered'], v_order.status);
    v_to := array_position(ARRAY['confirmed','processing','shipped','delivered'], p_status);
    IF v_to IS NULL OR v_to < 2 THEN RAISE EXCEPTION 'Unknown status'; END IF;
    IF v_from IS NULL THEN RAISE EXCEPTION 'This order is not paid or was cancelled'; END IF;
    IF v_carrier IS NOT NULL AND v_carrier NOT IN ('ups', 'usps', 'fedex', 'dhl') THEN RAISE EXCEPTION 'Choose the shipping company'; END IF;
    IF v_to = v_from THEN
        -- Same stage: an admin may correct the shipping company of a shipped order.
        IF v_carrier IS NOT NULL AND v_from >= 3 AND v_carrier IS DISTINCT FROM v_order.carrier THEN
            UPDATE public.orders SET carrier = v_carrier, updated_at = now() WHERE id = p_order_id;
        END IF;
        RETURN v_order.status;
    END IF;
    IF v_to < v_from THEN RAISE EXCEPTION 'Orders only move forward'; END IF;
    IF v_tracking IS NOT NULL AND v_tracking !~ '^[A-Za-z0-9][A-Za-z0-9 -]{3,39}$' THEN RAISE EXCEPTION 'Check the tracking number'; END IF;
    v_tracking := coalesce(v_tracking, v_order.tracking_number);
    v_carrier := coalesce(v_carrier, v_order.carrier);
    v_name := CASE v_carrier WHEN 'ups' THEN 'UPS' WHEN 'usps' THEN 'USPS' WHEN 'fedex' THEN 'FedEx' WHEN 'dhl' THEN 'DHL' END;
    IF v_to >= 3 AND v_tracking IS NULL THEN
        IF NOT v_order.is_simulated THEN RAISE EXCEPTION 'Add the tracking number'; END IF;
        v_tracking := 'HC' || upper(substr(replace(v_order.id::text, '-', ''), 1, 12));
    END IF;
    IF v_from < 3 AND v_to >= 3 AND v_carrier IS NULL AND NOT v_order.is_simulated THEN RAISE EXCEPTION 'Choose the shipping company'; END IF;
    v_place := nullif(concat_ws(', ', nullif(v_order.delivery_address->>'city', ''), nullif(v_order.delivery_address->>'region', '')), '');

    IF v_from < 2 THEN
        INSERT INTO public.order_events (order_id, status, description, customer_visible, performed_by)
        VALUES (p_order_id, 'processing', 'Being prepared at our warehouse', true, v_user);
    END IF;
    IF v_from < 3 AND v_to >= 3 THEN
        INSERT INTO public.order_events (order_id, status, description, customer_visible, performed_by)
        VALUES (p_order_id, 'shipped', 'Shipped' || coalesce(' with ' || v_name, '') || '. Tracking number ' || v_tracking, true, v_user);
        IF v_order.is_simulated THEN  -- keep the automatic timeline from adding its later shipping steps
            INSERT INTO public.order_events (order_id, status, description, customer_visible, performed_by)
            VALUES (p_order_id, 'shipped', 'In transit' || coalesce(' to ' || v_place, ''), true, v_user);
        END IF;
    END IF;
    IF v_to = 4 THEN
        INSERT INTO public.order_events (order_id, status, description, customer_visible, performed_by)
        VALUES (p_order_id, 'delivered', 'Delivered', true, v_user);
        UPDATE public.payment_transactions SET status = 'succeeded', confirmed_at = now(), updated_at = now()
        WHERE order_id = p_order_id AND transaction_type = 'payment' AND status = 'pending' AND provider = 'simulated';
    END IF;
    UPDATE public.orders SET status = p_status, tracking_number = v_tracking, carrier = v_carrier, updated_at = now() WHERE id = p_order_id;
    RETURN p_status;
END;
$function$;

CREATE FUNCTION public.admin_fulfil_order(p_order_id uuid, p_status text, p_tracking text DEFAULT NULL, p_carrier text DEFAULT NULL)
RETURNS text
LANGUAGE sql
SET search_path = ''
AS $$ SELECT private.espr_admin_fulfil_order(p_order_id, p_status, p_tracking, p_carrier); $$;

REVOKE ALL ON FUNCTION private.espr_admin_fulfil_order(uuid, text, text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_fulfil_order(uuid, text, text, text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.espr_admin_fulfil_order(uuid, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_fulfil_order(uuid, text, text, text) TO authenticated;

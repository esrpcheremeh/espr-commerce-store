-- Admin order actions (owner request 2026-12-18): staff move paid orders through fulfilment,
-- refund returned orders and keep internal notes, from Admin -> Orders.
--
-- 1. private.espr_admin_fulfil_order: confirmed -> processing -> shipped -> delivered, forward only.
--    Shipping needs a tracking number (store-made orders get one generated, as the timeline does).
--    Skipped steps are recorded too, so the automatic timeline never moves an order backwards.
-- 2. private.espr_admin_refund_order: full refund of a shipped or delivered order (returns),
--    optionally putting the items back in stock. Orders not yet shipped use the existing cancel,
--    which already refunds. Card payments taken by Stripe must be refunded through Stripe.
-- 3. private.espr_admin_note_order: internal note on the order timeline (not shown to customers).
-- Public wrappers run as the caller; each routine checks the owner/admin role itself.

CREATE FUNCTION private.espr_admin_fulfil_order(p_order_id uuid, p_status text, p_tracking text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_order record;
    v_from integer;
    v_to integer;
    v_tracking text := nullif(btrim(coalesce(p_tracking, '')), '');
    v_place text;
BEGIN
    IF v_user IS NULL OR NOT private.espr_is_admin() THEN RAISE EXCEPTION 'Unauthorized'; END IF;
    PERFORM private.espr_progress_orders();
    SELECT id, status, tracking_number, is_simulated, delivery_address INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
    v_from := array_position(ARRAY['confirmed','processing','shipped','delivered'], v_order.status);
    v_to := array_position(ARRAY['confirmed','processing','shipped','delivered'], p_status);
    IF v_to IS NULL OR v_to < 2 THEN RAISE EXCEPTION 'Unknown status'; END IF;
    IF v_from IS NULL THEN RAISE EXCEPTION 'This order is not paid or was cancelled'; END IF;
    IF v_to = v_from THEN RETURN v_order.status; END IF;
    IF v_to < v_from THEN RAISE EXCEPTION 'Orders only move forward'; END IF;
    IF v_tracking IS NOT NULL AND v_tracking !~ '^[A-Za-z0-9][A-Za-z0-9 -]{3,39}$' THEN RAISE EXCEPTION 'Check the tracking number'; END IF;
    v_tracking := coalesce(v_tracking, v_order.tracking_number);
    IF v_to >= 3 AND v_tracking IS NULL THEN
        IF NOT v_order.is_simulated THEN RAISE EXCEPTION 'Add the tracking number'; END IF;
        v_tracking := 'HC' || upper(substr(replace(v_order.id::text, '-', ''), 1, 12));
    END IF;
    v_place := nullif(concat_ws(', ', nullif(v_order.delivery_address->>'city', ''), nullif(v_order.delivery_address->>'region', '')), '');

    IF v_from < 2 THEN
        INSERT INTO public.order_events (order_id, status, description, customer_visible, performed_by)
        VALUES (p_order_id, 'processing', 'Being prepared at our warehouse', true, v_user);
    END IF;
    IF v_from < 3 AND v_to >= 3 THEN
        INSERT INTO public.order_events (order_id, status, description, customer_visible, performed_by)
        VALUES (p_order_id, 'shipped', 'Shipped. Tracking number ' || v_tracking, true, v_user);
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
    UPDATE public.orders SET status = p_status, tracking_number = v_tracking, updated_at = now() WHERE id = p_order_id;
    RETURN p_status;
END;
$$;

CREATE FUNCTION private.espr_admin_refund_order(p_order_id uuid, p_reason text, p_restock boolean)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_order record;
    v_payment record;
    v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
BEGIN
    IF v_user IS NULL OR NOT private.espr_is_admin() THEN RAISE EXCEPTION 'Unauthorized'; END IF;
    IF v_reason IS NULL OR length(v_reason) > 300 THEN RAISE EXCEPTION 'Add a short reason'; END IF;
    PERFORM private.espr_progress_orders();
    SELECT id, status INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
    IF v_order.status NOT IN ('shipped','delivered') THEN RAISE EXCEPTION 'Cancel this order instead'; END IF;
    SELECT * INTO v_payment FROM public.payment_transactions
    WHERE order_id = p_order_id AND transaction_type = 'payment' AND status = 'succeeded' ORDER BY created_at LIMIT 1 FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'No payment to refund'; END IF;
    IF v_payment.provider = 'stripe' THEN RAISE EXCEPTION 'Refund card payments in Stripe'; END IF;
    IF EXISTS (SELECT 1 FROM public.payment_transactions WHERE parent_transaction_id = v_payment.id AND transaction_type = 'refund' AND status = 'succeeded') THEN
        RAISE EXCEPTION 'Already refunded';
    END IF;

    INSERT INTO public.payment_transactions (order_id, provider, provider_reference, idempotency_key, payment_method, transaction_type, status, currency, amount_pesewas, parent_transaction_id, confirmed_at)
    VALUES (p_order_id, v_payment.provider, v_payment.provider_reference || '-R', 'refund:' || p_order_id, v_payment.payment_method, 'refund', 'succeeded', v_payment.currency, v_payment.amount_pesewas, v_payment.id, now());
    INSERT INTO public.order_events (order_id, status, description, customer_visible, performed_by) VALUES
        (p_order_id, v_order.status, 'Refund issued to your original payment method', true, v_user),
        (p_order_id, v_order.status, 'Refund reason: ' || v_reason, false, v_user);

    IF p_restock THEN
        PERFORM 1 FROM public.product_variants v JOIN public.order_items i ON i.variant_id = v.id
        WHERE i.order_id = p_order_id ORDER BY v.id FOR UPDATE OF v;
        UPDATE public.product_variants v SET stock_quantity = v.stock_quantity + i.quantity, updated_at = now()
        FROM public.order_items i WHERE i.order_id = p_order_id AND i.variant_id = v.id;
        INSERT INTO public.inventory_movements (variant_id, movement_type, quantity_delta, reference_id, idempotency_key, reason, performed_by)
        SELECT i.variant_id, 'return', i.quantity, p_order_id, 'return:' || p_order_id || ':' || i.variant_id, 'Returned order', v_user
        FROM public.order_items i WHERE i.order_id = p_order_id;
    END IF;
    RETURN v_payment.amount_pesewas;
END;
$$;

CREATE FUNCTION private.espr_admin_note_order(p_order_id uuid, p_note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_status text;
    v_note text := nullif(btrim(coalesce(p_note, '')), '');
BEGIN
    IF v_user IS NULL OR NOT private.espr_is_admin() THEN RAISE EXCEPTION 'Unauthorized'; END IF;
    IF v_note IS NULL OR length(v_note) > 500 THEN RAISE EXCEPTION 'Notes are 1 to 500 characters'; END IF;
    SELECT status INTO v_status FROM public.orders WHERE id = p_order_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
    INSERT INTO public.order_events (order_id, status, description, customer_visible, performed_by)
    VALUES (p_order_id, v_status, v_note, false, v_user);
END;
$$;

CREATE FUNCTION public.admin_fulfil_order(p_order_id uuid, p_status text, p_tracking text DEFAULT NULL)
RETURNS text LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.espr_admin_fulfil_order(p_order_id, p_status, p_tracking); $$;
CREATE FUNCTION public.admin_refund_order(p_order_id uuid, p_reason text, p_restock boolean DEFAULT false)
RETURNS bigint LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.espr_admin_refund_order(p_order_id, p_reason, p_restock); $$;
CREATE FUNCTION public.admin_note_order(p_order_id uuid, p_note text)
RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.espr_admin_note_order(p_order_id, p_note); $$;

REVOKE ALL ON FUNCTION private.espr_admin_fulfil_order(uuid, text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_admin_refund_order(uuid, text, boolean) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_admin_note_order(uuid, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_fulfil_order(uuid, text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_refund_order(uuid, text, boolean) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_note_order(uuid, text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.espr_admin_fulfil_order(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION private.espr_admin_refund_order(uuid, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION private.espr_admin_note_order(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_fulfil_order(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_refund_order(uuid, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_note_order(uuid, text) TO authenticated;

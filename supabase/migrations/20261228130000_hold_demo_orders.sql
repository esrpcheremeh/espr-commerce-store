-- Test orders held at a status (owner 2026-12-27: "I want to see different statuses when I click. So please simulate").
-- Store-made (simulated) orders move from confirmed to delivered by themselves within 10 minutes. A
-- simulated order with the internal note "Held for demo" now stays where it is, so every status can be
-- shown; staff can still ship or deliver it by hand. Real orders never move by themselves (unchanged).
-- Same body as 20261214120000 apart from the hold condition; grants unchanged (CREATE OR REPLACE keeps them).
CREATE OR REPLACE FUNCTION private.espr_progress_orders()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_admin boolean := private.espr_is_admin();
    v_order record;
    v_step record;
    v_place text;
    v_changed integer := 0;
BEGIN
    IF v_user IS NULL THEN RAISE EXCEPTION 'Sign-in required'; END IF;
    FOR v_order IN
        SELECT o.id, o.status, o.tracking_number, o.delivery_address,
               coalesce((SELECT min(e.created_at) FROM public.order_events e WHERE e.order_id = o.id AND e.status = 'confirmed'), o.created_at) AS t0
        FROM public.orders o
        WHERE o.is_simulated AND o.status IN ('confirmed','processing','shipped')
          AND (v_admin OR o.user_id = v_user)
          -- Held for demo (owner 2026-12-27): an internal note with exactly these words stops the automatic steps.
          AND NOT EXISTS (SELECT 1 FROM public.order_events h WHERE h.order_id = o.id AND NOT h.customer_visible AND h.description = 'Held for demo')
        ORDER BY o.id FOR UPDATE OF o
    LOOP
        v_place := nullif(concat_ws(', ', nullif(v_order.delivery_address->>'city', ''), nullif(v_order.delivery_address->>'region', '')), '');
        FOR v_step IN
            SELECT * FROM (VALUES
                (1, 'processing', 1, 'Being prepared', 'Being prepared at our warehouse'),
                (2, 'shipped', 3, 'Shipped', 'Shipped. Tracking number ' || coalesce(v_order.tracking_number, 'HC' || upper(substr(replace(v_order.id::text, '-', ''), 1, 12)))),
                (3, 'shipped', 5, 'In transit', 'In transit' || coalesce(' to ' || v_place, '')),
                (4, 'shipped', 7, 'Out for delivery', 'Out for delivery' || coalesce(' in ' || v_place, '')),
                (5, 'delivered', 10, 'Delivered', 'Delivered'))
                AS s(n, status, minutes, prefix, description)
            WHERE v_order.t0 + make_interval(mins => s.minutes) <= now()
              AND NOT EXISTS (SELECT 1 FROM public.order_events e WHERE e.order_id = v_order.id AND e.status = s.status AND e.description LIKE s.prefix || '%')
            ORDER BY s.n
        LOOP
            INSERT INTO public.order_events (order_id, status, description, customer_visible, created_at)
            VALUES (v_order.id, v_step.status, v_step.description, true, v_order.t0 + make_interval(mins => v_step.minutes));
            UPDATE public.orders SET status = v_step.status, updated_at = now(),
                   tracking_number = CASE WHEN v_step.status = 'shipped' THEN coalesce(tracking_number, 'HC' || upper(substr(replace(id::text, '-', ''), 1, 12))) ELSE tracking_number END
            WHERE id = v_order.id;
            IF v_step.status = 'delivered' THEN
                UPDATE public.payment_transactions SET status = 'succeeded', confirmed_at = v_order.t0 + make_interval(mins => 10), updated_at = now()
                WHERE order_id = v_order.id AND transaction_type = 'payment' AND status = 'pending' AND provider = 'simulated';
            END IF;
            v_changed := v_changed + 1;
        END LOOP;
    END LOOP;
    RETURN v_changed;
END;
$$;

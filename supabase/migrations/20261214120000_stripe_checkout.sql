-- Stripe card payments for US checkout, and a full shipment timeline for test orders.
-- APPROVED by owner 2026-12-14 ("Yes, add and apply"; Stripe embedded on our page; test keys first).
-- docs/decisions/0004-stripe-us-card-payments.md. No table or column is added.
--
-- Money rule: an order paid by Stripe is confirmed only by the server after Stripe says the
-- PaymentIntent succeeded (signed webhook, or the server reading the PaymentIntent from Stripe),
-- for exactly the order total and currency. The browser never marks an order paid.
--
-- 1. private.espr_create_order: the existing checkout body, shared by the simulated checkout
--    (public.place_order, unchanged behaviour) and Stripe checkout. Stripe orders start 'pending'
--    with a pending 'stripe' payment; stock is held while the customer pays.
-- 2. Server-only routines (service_role): place a Stripe order for a verified user, attach the
--    PaymentIntent, confirm the payment, record a refund, cancel a paid order with its refund,
--    and cancel orders left unpaid.
-- 3. private.espr_cancel_order: a card payment taken by Stripe is refunded through the store's
--    server (which calls Stripe), so customers cannot cancel it directly.
-- 4. private.espr_progress_orders: test orders (is_simulated) move through a shipment timeline
--    from the moment they are confirmed: prepared, shipped with a test tracking number, in
--    transit, out for delivery, delivered. Stripe orders made with test keys are test orders.

-- 1. Order creation shared by both checkouts.
CREATE FUNCTION private.espr_create_order(p_user uuid, p_checkout_key text, p_items jsonb, p_address jsonb,
    p_payment_method text, p_stripe boolean, p_simulated boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_us boolean := coalesce(jsonb_typeof(p_address) = 'object' AND p_address->>'country' = 'US', false);
    v_currency text;
    v_order uuid;
    v_existing record;
    v_address jsonb;
    v_subtotal bigint := 0;
    v_shipping bigint := 0;
    v_tax bigint := 0;
    v_line record;
    v_lines jsonb;
    v_count integer;
    v_quote record;
    v_regions text[] := ARRAY['Ahafo','Ashanti','Bono','Bono East','Central','Eastern','Greater Accra','North East',
        'Northern','Oti','Savannah','Upper East','Upper West','Volta','Western','Western North'];
BEGIN
    IF p_user IS NULL THEN RAISE EXCEPTION 'Sign-in required'; END IF;
    IF p_checkout_key IS NULL OR length(p_checkout_key) NOT BETWEEN 8 AND 100 THEN RAISE EXCEPTION 'Invalid checkout key'; END IF;
    IF p_payment_method IS NULL OR p_payment_method NOT IN ('momo','card','cod') OR (v_us AND p_payment_method <> 'card') THEN
        RAISE EXCEPTION 'Invalid payment method';
    END IF;
    IF p_stripe AND NOT v_us THEN RAISE EXCEPTION 'Invalid payment method'; END IF;

    PERFORM pg_advisory_xact_lock(hashtext('espr_place_order:' || p_checkout_key));
    SELECT id, user_id INTO v_existing FROM public.orders WHERE checkout_key = p_checkout_key;
    IF FOUND THEN
        IF v_existing.user_id <> p_user THEN RAISE EXCEPTION 'Conflicting checkout'; END IF;
        RETURN v_existing.id;  -- replay of the same checkout
    END IF;

    IF jsonb_typeof(p_address) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Invalid address'; END IF;
    IF v_us THEN
        v_currency := 'USD';
        v_address := private.espr_us_address(p_address);
    ELSE
        v_currency := 'GHS';
        v_address := jsonb_strip_nulls(jsonb_build_object(
            'recipient_name', btrim(p_address->>'recipient_name'),
            'phone', btrim(p_address->>'phone'),
            'place', btrim(p_address->>'place'),
            'city', btrim(p_address->>'city'),
            'region', btrim(p_address->>'region'),
            'address_line', btrim(p_address->>'address_line'),
            'digital_address', NULLIF(btrim(p_address->>'digital_address'), ''),
            'lat', CASE WHEN jsonb_typeof(p_address->'lat') = 'number' THEN p_address->'lat' END,
            'lon', CASE WHEN jsonb_typeof(p_address->'lon') = 'number' THEN p_address->'lon' END
        ));
        IF length(coalesce(v_address->>'recipient_name','')) NOT BETWEEN 2 AND 80
           OR coalesce(v_address->>'phone','') !~ '^\+233[2-5][0-9]{8}$'
           OR NOT (coalesce(v_address->>'region','') = ANY (v_regions))
           OR length(coalesce(v_address->>'place','')) NOT BETWEEN 1 AND 120
           OR length(coalesce(v_address->>'city','')) NOT BETWEEN 1 AND 120
           OR length(coalesce(v_address->>'address_line','')) NOT BETWEEN 3 AND 200
           OR (v_address ? 'digital_address' AND (v_address->>'digital_address') !~ '^[A-Z]{2}-[0-9]{3,4}-[0-9]{4}$') THEN
            RAISE EXCEPTION 'Invalid address';
        END IF;
    END IF;

    v_lines := private.espr_order_lines(p_items);

    -- Lock variants in a fixed order, then check availability against published data in this currency.
    PERFORM 1 FROM public.product_variants v JOIN jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer) ON l.variant_id = v.id ORDER BY v.id FOR UPDATE OF v;
    SELECT count(*) INTO v_count
    FROM jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer)
    JOIN public.product_variants v ON v.id = l.variant_id AND v.is_active AND v.currency = v_currency
    JOIN public.products p ON p.id = v.product_id AND p.status = 'active';
    IF v_count <> jsonb_array_length(v_lines) THEN RAISE EXCEPTION 'Item unavailable'; END IF;
    FOR v_line IN
        SELECT p.name FROM jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer) JOIN public.product_variants v ON v.id = l.variant_id
        JOIN public.products p ON p.id = v.product_id WHERE v.stock_quantity < l.quantity
    LOOP
        RAISE EXCEPTION 'Out of stock: %', v_line.name;
    END LOOP;

    IF v_us THEN
        SELECT * INTO v_quote FROM private.espr_us_charges(v_lines, v_address->>'region', v_address->>'postal_code');
        v_subtotal := v_quote.subtotal; v_shipping := v_quote.shipping; v_tax := v_quote.tax;
    ELSE
        SELECT sum(l.quantity::bigint * v.price_pesewas) INTO v_subtotal
        FROM jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer) JOIN public.product_variants v ON v.id = l.variant_id;
        v_shipping := private.espr_delivery_fee(v_address->>'region', (v_address->>'lat')::double precision, (v_address->>'lon')::double precision);
    END IF;

    INSERT INTO public.orders (user_id, checkout_key, status, currency, subtotal_pesewas, delivery_fee_pesewas, tax_pesewas, delivery_address, is_simulated)
    VALUES (p_user, p_checkout_key, CASE WHEN p_stripe THEN 'pending' ELSE 'confirmed' END, v_currency, v_subtotal, v_shipping, v_tax, v_address, p_simulated)
    RETURNING id INTO v_order;

    INSERT INTO public.order_items (order_id, variant_id, product_name, variant_name, sku, quantity, unit_price_pesewas)
    SELECT v_order, v.id, p.name, v.name, v.sku, l.quantity, v.price_pesewas
    FROM jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer) JOIN public.product_variants v ON v.id = l.variant_id JOIN public.products p ON p.id = v.product_id;

    UPDATE public.product_variants v SET stock_quantity = v.stock_quantity - l.quantity, updated_at = now()
    FROM jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer) WHERE l.variant_id = v.id;
    INSERT INTO public.inventory_movements (variant_id, movement_type, quantity_delta, reference_id, idempotency_key, reason, performed_by)
    SELECT l.variant_id, 'sale', -l.quantity, v_order, 'order:' || v_order || ':' || l.variant_id, 'Customer order', p_user
    FROM jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer);

    IF p_stripe THEN
        INSERT INTO public.payment_transactions (order_id, provider, provider_reference, idempotency_key, payment_method, status, currency, amount_pesewas)
        SELECT v_order, 'stripe', NULL, 'pay:' || v_order, 'card', 'pending', v_currency, o.total_pesewas
        FROM public.orders o WHERE o.id = v_order;
        INSERT INTO public.order_events (order_id, status, description, customer_visible, performed_by)
        VALUES (v_order, 'pending', 'Order placed. Waiting for payment.', true, p_user);
    ELSE
        INSERT INTO public.payment_transactions (order_id, provider, provider_reference, idempotency_key, payment_method, status, currency, amount_pesewas, confirmed_at)
        SELECT v_order, 'simulated', 'SIM-' || upper(substr(replace(v_order::text, '-', ''), 1, 10)), 'pay:' || v_order, p_payment_method,
               CASE WHEN p_payment_method = 'cod' THEN 'pending' ELSE 'succeeded' END,
               v_currency, o.total_pesewas, CASE WHEN p_payment_method = 'cod' THEN NULL ELSE now() END
        FROM public.orders o WHERE o.id = v_order;
        INSERT INTO public.order_events (order_id, status, description, customer_visible, performed_by)
        VALUES (v_order, 'confirmed', CASE WHEN p_payment_method = 'cod' THEN 'Order placed. Pay on delivery.' ELSE 'Order placed and paid.' END, true, p_user);
    END IF;

    RETURN v_order;
END;
$$;

-- The simulated checkout keeps its signature, grants and behaviour.
CREATE OR REPLACE FUNCTION private.espr_place_order(p_checkout_key text, p_items jsonb, p_address jsonb, p_payment_method text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign-in required'; END IF;
    RETURN private.espr_create_order(auth.uid(), p_checkout_key, p_items, p_address, p_payment_method, false, true);
END;
$$;

-- Restock and record a cancellation (shared by the routines below).
CREATE FUNCTION private.espr_restock_order(p_order_id uuid, p_by uuid, p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    UPDATE public.orders SET status = 'cancelled', updated_at = now() WHERE id = p_order_id;
    INSERT INTO public.order_events (order_id, status, description, customer_visible, performed_by)
    VALUES (p_order_id, 'cancelled', p_reason, true, p_by);
    PERFORM 1 FROM public.product_variants v JOIN public.order_items i ON i.variant_id = v.id
    WHERE i.order_id = p_order_id ORDER BY v.id FOR UPDATE OF v;
    UPDATE public.product_variants v SET stock_quantity = v.stock_quantity + i.quantity, updated_at = now()
    FROM public.order_items i WHERE i.order_id = p_order_id AND i.variant_id = v.id;
    INSERT INTO public.inventory_movements (variant_id, movement_type, quantity_delta, reference_id, idempotency_key, reason, performed_by)
    SELECT i.variant_id, 'cancellation', i.quantity, p_order_id, 'cancel:' || p_order_id || ':' || i.variant_id, p_reason, p_by
    FROM public.order_items i WHERE i.order_id = p_order_id;
END;
$$;

-- 2a. Place a Stripe order for a user the server has verified. Replays return the same order.
CREATE FUNCTION public.espr_place_stripe_order(p_user_id uuid, p_checkout_key text, p_items jsonb, p_address jsonb, p_test_mode boolean)
RETURNS TABLE (order_id uuid, order_number bigint, status text, total bigint, currency text, provider text, intent_id text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_id uuid;
BEGIN
    IF p_test_mode IS NULL THEN RAISE EXCEPTION 'Invalid mode'; END IF;
    IF NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = p_user_id) THEN RAISE EXCEPTION 'Sign-in required'; END IF;
    v_id := private.espr_create_order(p_user_id, p_checkout_key, p_items, p_address, 'card', true, p_test_mode);
    RETURN QUERY
    SELECT o.id, o.order_number, o.status, o.total_pesewas, o.currency, p.provider, p.provider_reference
    FROM public.orders o
    LEFT JOIN public.payment_transactions p ON p.order_id = o.id AND p.transaction_type = 'payment'
    WHERE o.id = v_id;
END;
$$;

-- 2b. Link the PaymentIntent created for the order (once; the same id may be attached again).
CREATE FUNCTION public.espr_attach_stripe_intent(p_order_id uuid, p_intent_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    IF p_intent_id IS NULL OR p_intent_id !~ '^pi_[A-Za-z0-9_]{6,120}$' THEN RAISE EXCEPTION 'Invalid payment reference'; END IF;
    UPDATE public.payment_transactions t SET provider_reference = p_intent_id, updated_at = now()
    FROM public.orders o
    WHERE t.order_id = p_order_id AND o.id = t.order_id AND o.status = 'pending'
      AND t.provider = 'stripe' AND t.transaction_type = 'payment' AND t.status IN ('pending','processing','failed')
      AND (t.provider_reference IS NULL OR t.provider_reference = p_intent_id);
    IF NOT FOUND THEN RAISE EXCEPTION 'Payment cannot be linked'; END IF;
END;
$$;

-- 2c. Stripe says the PaymentIntent succeeded. Returns 'confirmed' (order confirmed now),
-- 'already' (nothing to do), 'refund' (the order was cancelled first: the server refunds),
-- 'mismatch' (amount or currency differs: nothing changes) or 'unknown'.
CREATE FUNCTION public.espr_confirm_stripe_payment(p_intent_id text, p_amount bigint, p_currency text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_order_id uuid;
    v_order record;
    v_pay record;
BEGIN
    SELECT t.order_id INTO v_order_id FROM public.payment_transactions t
    WHERE t.provider = 'stripe' AND t.provider_reference = p_intent_id AND t.transaction_type = 'payment';
    IF NOT FOUND THEN RETURN 'unknown'; END IF;
    SELECT id, status, total_pesewas, currency INTO v_order FROM public.orders WHERE id = v_order_id FOR UPDATE;
    SELECT * INTO v_pay FROM public.payment_transactions
    WHERE provider = 'stripe' AND provider_reference = p_intent_id AND transaction_type = 'payment' FOR UPDATE;
    IF p_amount IS DISTINCT FROM v_order.total_pesewas OR upper(coalesce(p_currency, '')) <> v_order.currency
       OR p_amount IS DISTINCT FROM v_pay.amount_pesewas THEN
        RETURN 'mismatch';
    END IF;
    IF v_pay.status <> 'succeeded' THEN
        UPDATE public.payment_transactions SET status = 'succeeded', confirmed_at = now(), updated_at = now() WHERE id = v_pay.id;
    END IF;
    IF v_order.status = 'pending' THEN
        UPDATE public.orders SET status = 'confirmed', updated_at = now() WHERE id = v_order.id;
        INSERT INTO public.order_events (order_id, status, description, customer_visible)
        VALUES (v_order.id, 'confirmed', 'Payment received. Order confirmed.', true);
        RETURN 'confirmed';
    ELSIF v_order.status = 'cancelled' THEN
        IF EXISTS (SELECT 1 FROM public.payment_transactions WHERE parent_transaction_id = v_pay.id AND transaction_type = 'refund') THEN
            RETURN 'already';
        END IF;
        RETURN 'refund';
    END IF;
    RETURN 'already';
END;
$$;

-- 2d. Record the Stripe refund of an order's card payment (once).
CREATE FUNCTION public.espr_record_stripe_refund(p_order_id uuid, p_refund_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_pay record;
BEGIN
    IF p_refund_id IS NULL OR p_refund_id !~ '^re_[A-Za-z0-9_]{6,120}$' THEN RAISE EXCEPTION 'Invalid refund reference'; END IF;
    PERFORM 1 FROM public.orders WHERE id = p_order_id FOR UPDATE;
    SELECT * INTO v_pay FROM public.payment_transactions
    WHERE order_id = p_order_id AND provider = 'stripe' AND transaction_type = 'payment' AND status = 'succeeded' FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'No card payment to refund'; END IF;
    IF EXISTS (SELECT 1 FROM public.payment_transactions WHERE parent_transaction_id = v_pay.id AND transaction_type = 'refund') THEN RETURN; END IF;
    INSERT INTO public.payment_transactions (order_id, provider, provider_reference, idempotency_key, payment_method, transaction_type, status, currency, amount_pesewas, parent_transaction_id, confirmed_at)
    VALUES (p_order_id, 'stripe', p_refund_id, 'refund:' || p_order_id, 'card', 'refund', 'succeeded', v_pay.currency, v_pay.amount_pesewas, v_pay.id, now());
END;
$$;

-- 2e. Cancel an order paid by card after the server refunded it at Stripe (owner of the order only).
CREATE FUNCTION public.espr_cancel_paid_order(p_order_id uuid, p_user_id uuid, p_refund_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_order record;
BEGIN
    SELECT id, status, user_id INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND OR v_order.user_id IS DISTINCT FROM p_user_id THEN RAISE EXCEPTION 'Order not found'; END IF;
    IF v_order.status NOT IN ('pending','confirmed','processing','cancelled') THEN RAISE EXCEPTION 'Order can no longer be cancelled'; END IF;
    IF v_order.status <> 'cancelled' THEN
        PERFORM private.espr_restock_order(p_order_id, p_user_id, 'Order cancelled. Card payment refunded.');
    END IF;
    PERFORM public.espr_record_stripe_refund(p_order_id, p_refund_id);
END;
$$;

-- 2f. Cancel Stripe orders still unpaid after p_older_than (at least 1 hour) and release their stock.
-- Returns the cancelled orders and their PaymentIntents, which the server cancels at Stripe.
CREATE FUNCTION public.espr_expire_unpaid_orders(p_older_than interval)
RETURNS TABLE (order_id uuid, intent_id text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v record;
BEGIN
    FOR v IN
        SELECT o.id, t.id AS pay_id, t.provider_reference FROM public.orders o
        JOIN public.payment_transactions t ON t.order_id = o.id AND t.transaction_type = 'payment' AND t.provider = 'stripe'
        WHERE o.status = 'pending' AND t.status IN ('pending','processing','failed')
          AND o.created_at < now() - greatest(coalesce(p_older_than, interval '1 day'), interval '1 hour')
        ORDER BY o.created_at LIMIT 200
        FOR UPDATE OF o SKIP LOCKED
    LOOP
        PERFORM private.espr_restock_order(v.id, NULL, 'Cancelled: payment was not completed.');
        UPDATE public.payment_transactions SET status = 'cancelled', updated_at = now() WHERE id = v.pay_id;
        order_id := v.id; intent_id := v.provider_reference;
        RETURN NEXT;
    END LOOP;
END;
$$;

-- 3. Customer cancellation (unchanged except: a Stripe card payment must be refunded by the server).
CREATE OR REPLACE FUNCTION private.espr_cancel_order(p_order_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_order record;
    v_payment record;
BEGIN
    IF v_user IS NULL THEN RAISE EXCEPTION 'Sign-in required'; END IF;
    PERFORM private.espr_progress_orders();
    SELECT id, status, user_id INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND OR (v_order.user_id <> v_user AND NOT private.espr_is_admin()) THEN RAISE EXCEPTION 'Order not found'; END IF;
    IF v_order.status = 'cancelled' THEN RETURN; END IF;
    IF v_order.status NOT IN ('pending','confirmed','processing') THEN RAISE EXCEPTION 'Order can no longer be cancelled'; END IF;
    IF EXISTS (SELECT 1 FROM public.payment_transactions WHERE order_id = p_order_id AND provider = 'stripe'
               AND transaction_type = 'payment' AND status = 'succeeded') THEN
        RAISE EXCEPTION 'Paid by card: cancel through the store';
    END IF;

    UPDATE public.orders SET status = 'cancelled', updated_at = now() WHERE id = p_order_id;
    INSERT INTO public.order_events (order_id, status, description, customer_visible, performed_by)
    VALUES (p_order_id, 'cancelled', 'Order cancelled', true, v_user);

    PERFORM 1 FROM public.product_variants v JOIN public.order_items i ON i.variant_id = v.id
    WHERE i.order_id = p_order_id ORDER BY v.id FOR UPDATE OF v;
    UPDATE public.product_variants v SET stock_quantity = v.stock_quantity + i.quantity, updated_at = now()
    FROM public.order_items i WHERE i.order_id = p_order_id AND i.variant_id = v.id;
    INSERT INTO public.inventory_movements (variant_id, movement_type, quantity_delta, reference_id, idempotency_key, reason, performed_by)
    SELECT i.variant_id, 'cancellation', i.quantity, p_order_id, 'cancel:' || p_order_id || ':' || i.variant_id, 'Order cancelled', v_user
    FROM public.order_items i WHERE i.order_id = p_order_id;

    SELECT * INTO v_payment FROM public.payment_transactions
    WHERE order_id = p_order_id AND transaction_type = 'payment' ORDER BY created_at LIMIT 1 FOR UPDATE;
    IF FOUND AND v_payment.status = 'succeeded' THEN
        INSERT INTO public.payment_transactions (order_id, provider, provider_reference, idempotency_key, payment_method, transaction_type, status, currency, amount_pesewas, parent_transaction_id, confirmed_at)
        VALUES (p_order_id, v_payment.provider, v_payment.provider_reference || '-R', 'refund:' || p_order_id, v_payment.payment_method, 'refund', 'succeeded', v_payment.currency, v_payment.amount_pesewas, v_payment.id, now());
    ELSIF FOUND AND v_payment.status IN ('pending','processing','failed') THEN
        UPDATE public.payment_transactions SET status = 'cancelled', updated_at = now() WHERE id = v_payment.id;
    END IF;
END;
$$;

-- 4. Test orders: shipment timeline from confirmation (fast clock for the demo, minutes after
-- the order was confirmed): prepared 1, shipped with a test tracking number 3, in transit 5,
-- out for delivery 7, delivered 10. Events are back-dated to when each step happened.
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

-- Privileges: helpers are internal; the Stripe routines run only from the store's server
-- (service_role, SUPABASE_SECRET_KEY). Replaced functions keep their existing grants.
REVOKE ALL ON FUNCTION private.espr_create_order(uuid, text, jsonb, jsonb, text, boolean, boolean) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_restock_order(uuid, uuid, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.espr_place_stripe_order(uuid, text, jsonb, jsonb, boolean) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.espr_attach_stripe_intent(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.espr_confirm_stripe_payment(text, bigint, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.espr_record_stripe_refund(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.espr_cancel_paid_order(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.espr_expire_unpaid_orders(interval) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.espr_place_stripe_order(uuid, text, jsonb, jsonb, boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.espr_attach_stripe_intent(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.espr_confirm_stripe_payment(text, bigint, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.espr_record_stripe_refund(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.espr_cancel_paid_order(uuid, uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.espr_expire_unpaid_orders(interval) TO service_role;

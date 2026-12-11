-- US checkout in test mode (owner 2026-12-11: "for now we will be processing the pay which is not
-- real until i buy domain ... everything will operate as real but we know its not real").
--
-- Orders, stock, shipping, New York sales tax, tracking, cancellation and refunds work end to end in
-- US dollars. Payments stay simulated (provider 'simulated', orders.is_simulated = true): no card
-- details are collected and no money moves. Stripe replaces the simulated payment before launch
-- (docs/decisions/0004-stripe-us-card-payments.md). No table or column is added.
--
-- 1. private.espr_order_lines: the existing item checks, shared by checkout and the quote.
-- 2. private.espr_us_address: US address and phone checks (50 states + DC, ZIP, +1 number).
-- 3. private.espr_us_tv_shipping / espr_ny_tax_rate / espr_us_charges: shipping (src/config/us-policies.ts)
--    and New York sales tax, calculated here so the browser never decides an amount.
-- 4. public.quote_order: shipping and tax for the checkout summary before the order is placed (signed-in or guest session).
-- 5. private.espr_place_order: US branch (USD, card only, shipping + tax); every order now checks
--    that its items are priced in the order's currency.
-- 6. private.espr_cancel_order: refunds are recorded in the payment's currency (was the GHS default).

-- 1. Items: 1-50 lines, quantity 1-20 each after merging duplicates.
CREATE FUNCTION private.espr_order_lines(p_items jsonb)
RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path = ''
AS $$
DECLARE v_lines jsonb;
BEGIN
    IF jsonb_typeof(p_items) IS DISTINCT FROM 'array' OR jsonb_array_length(p_items) NOT BETWEEN 1 AND 50 THEN
        RAISE EXCEPTION 'Invalid items';
    END IF;
    BEGIN
        SELECT jsonb_agg(jsonb_build_object('variant_id', x.variant_id, 'quantity', x.quantity)) INTO v_lines
        FROM (SELECT (e->>'variant_id')::uuid AS variant_id, sum((e->>'quantity')::integer) AS quantity
              FROM jsonb_array_elements(p_items) e GROUP BY 1) x;
    EXCEPTION WHEN invalid_text_representation OR numeric_value_out_of_range OR data_exception THEN
        RAISE EXCEPTION 'Invalid items';
    END;
    IF EXISTS (SELECT 1 FROM jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer)
               WHERE l.variant_id IS NULL OR l.quantity IS NULL OR l.quantity NOT BETWEEN 1 AND 20) THEN
        RAISE EXCEPTION 'Invalid items';
    END IF;
    RETURN v_lines;
END;
$$;

-- 2. US shipping address: only known fields, trimmed and checked.
CREATE FUNCTION private.espr_us_address(p jsonb)
RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path = ''
AS $$
DECLARE
    v jsonb;
    v_states text[] := ARRAY['AL','AK','AZ','AR','CA','CO','CT','DE','DC','FL','GA','HI','ID','IL','IN','IA','KS','KY',
        'LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI',
        'SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'];
BEGIN
    IF jsonb_typeof(p) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Invalid address'; END IF;
    v := jsonb_strip_nulls(jsonb_build_object(
        'country', 'US',
        'recipient_name', btrim(p->>'recipient_name'),
        'phone', btrim(p->>'phone'),
        'address_line', btrim(p->>'address_line'),
        'address_line2', NULLIF(btrim(p->>'address_line2'), ''),
        'city', btrim(p->>'city'),
        'place', btrim(p->>'city'),
        'region', upper(btrim(p->>'region')),
        'postal_code', btrim(p->>'postal_code')
    ));
    IF length(coalesce(v->>'recipient_name','')) NOT BETWEEN 2 AND 80
       OR coalesce(v->>'phone','') !~ '^\+1[2-9][0-9]{2}[2-9][0-9]{6}$'
       OR length(coalesce(v->>'address_line','')) NOT BETWEEN 3 AND 200
       OR length(coalesce(v->>'address_line2','')) > 60
       OR length(coalesce(v->>'city','')) NOT BETWEEN 2 AND 60
       OR NOT (coalesce(v->>'region','') = ANY (v_states))
       OR coalesce(v->>'postal_code','') !~ '^[0-9]{5}(-[0-9]{4})?$' THEN
        RAISE EXCEPTION 'Invalid address';
    END IF;
    RETURN v;
END;
$$;

-- 3a. Shipping for one TV by delivery zone (US_TV_SHIPPING_ZONES in src/config/us-policies.ts; keep in
-- step). Ground parcel up to 55 inches, curbside freight above. NULL where TVs do not ship.
CREATE FUNCTION private.espr_us_tv_shipping(p_state text, p_inches integer)
RETURNS bigint LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$
    SELECT CASE WHEN coalesce(p_inches, 999) <= 55 THEN z.parcel ELSE z.freight END
    FROM (VALUES
        (ARRAY['CT','DC','DE','MA','MD','ME','NH','NJ','NY','PA','RI','VA','VT','WV'], 2999::bigint, 7999::bigint),
        (ARRAY['AL','FL','GA','IL','IN','KY','MI','NC','OH','SC','TN','WI'], 3999::bigint, 9999::bigint),
        (ARRAY['AR','IA','KS','LA','MN','MO','MS','ND','NE','OK','SD','TX'], 4999::bigint, 11999::bigint),
        (ARRAY['AZ','CA','CO','ID','MT','NM','NV','OR','UT','WA','WY'], 5999::bigint, 14999::bigint)
    ) AS z(states, parcel, freight)
    WHERE upper(p_state) = ANY (z.states);
$$;

-- 3b. New York combined sales tax rate (percent) by ZIP area, for New York addresses only. Test-mode
-- estimate from the published state + local rates: New York City 8.875%; Nassau and Suffolk
-- 8.625%; Westchester and Rockland 8.375%; Erie (Buffalo) 8.75%; elsewhere 8%. Replace with
-- Stripe Tax or the accountant's rate table before taking real payments.
CREATE FUNCTION private.espr_ny_tax_rate(p_zip text)
RETURNS numeric LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$
    SELECT CASE
        WHEN left(p_zip, 3) IN ('100','101','102','103','104','111','112','113','114','116') THEN 8.875
        WHEN left(p_zip, 3) IN ('110','115','117','118','119') THEN 8.625
        WHEN left(p_zip, 3) IN ('105','106','107','108','109') THEN 8.375
        WHEN left(p_zip, 3) = '142' THEN 8.75
        ELSE 8.0
    END;
$$;

-- 3c. Subtotal, shipping and tax for normalised lines to a state and ZIP. Small items (anything not
-- in the ESPR TVs category) ship free when they total $35 or more, otherwise $5.99; each TV ships
-- by zone and screen size. New York orders pay sales tax on items and shipping.
CREATE FUNCTION private.espr_us_charges(p_lines jsonb, p_state text, p_zip text)
RETURNS TABLE (subtotal bigint, shipping bigint, tax bigint)
LANGUAGE plpgsql STABLE SET search_path = ''
AS $$
DECLARE
    v_small bigint;
    v_tv_count bigint;
    v_tv_shipping bigint;
BEGIN
    SELECT coalesce(sum(l.quantity::bigint * v.price_pesewas), 0),
           coalesce(sum(CASE WHEN c.slug = 'espr-tvs' THEN 0 ELSE l.quantity::bigint * v.price_pesewas END), 0),
           coalesce(sum(CASE WHEN c.slug = 'espr-tvs' THEN l.quantity ELSE 0 END), 0),
           sum(CASE WHEN c.slug = 'espr-tvs' THEN l.quantity::bigint * private.espr_us_tv_shipping(p_state,
               coalesce(substring(v.attributes->>'Screen size' FROM '([0-9]+)')::integer, substring(v.name FROM '([0-9]+)"')::integer)) ELSE 0 END)
    INTO subtotal, v_small, v_tv_count, v_tv_shipping
    FROM jsonb_to_recordset(p_lines) AS l(variant_id uuid, quantity integer)
    JOIN public.product_variants v ON v.id = l.variant_id
    JOIN public.products p ON p.id = v.product_id
    LEFT JOIN public.categories c ON c.id = p.category_id;

    IF v_tv_count > 0 AND v_tv_shipping IS NULL THEN RAISE EXCEPTION 'TVs do not ship to this state'; END IF;
    shipping := CASE WHEN v_small = 0 OR v_small >= 3500 THEN 0 ELSE 599 END + coalesce(v_tv_shipping, 0);
    tax := CASE WHEN upper(p_state) = 'NY' THEN round((subtotal + shipping) * private.espr_ny_tax_rate(p_zip) / 100)::bigint ELSE 0 END;
    RETURN NEXT;
END;
$$;

-- 4. Quote for the checkout summary (US): published USD items only; nothing is stored or reserved.
CREATE FUNCTION private.espr_quote_order(p_items jsonb, p_address jsonb)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_lines jsonb := private.espr_order_lines(p_items);
    v_state text := upper(btrim(p_address->>'region'));
    v_zip text := btrim(p_address->>'postal_code');
    v_count integer;
    q record;
BEGIN
    IF jsonb_typeof(p_address) IS DISTINCT FROM 'object' OR p_address->>'country' IS DISTINCT FROM 'US'
       OR coalesce(v_zip, '') !~ '^[0-9]{5}(-[0-9]{4})?$' OR coalesce(v_state, '') !~ '^[A-Z]{2}$' THEN
        RAISE EXCEPTION 'Invalid address';
    END IF;
    SELECT count(*) INTO v_count
    FROM jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer)
    JOIN public.product_variants v ON v.id = l.variant_id AND v.is_active AND v.currency = 'USD'
    JOIN public.products p ON p.id = v.product_id AND p.status = 'active';
    IF v_count <> jsonb_array_length(v_lines) THEN RAISE EXCEPTION 'Item unavailable'; END IF;
    SELECT * INTO q FROM private.espr_us_charges(v_lines, v_state, v_zip);
    RETURN jsonb_build_object('currency', 'USD', 'subtotal', q.subtotal, 'shipping', q.shipping, 'tax', q.tax,
                              'total', q.subtotal + q.shipping + q.tax);
END;
$$;

CREATE FUNCTION public.quote_order(p_items jsonb, p_address jsonb)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.espr_quote_order(p_items, p_address); $$;

-- 5. Checkout: Ghana as before (plus the currency check); US in dollars with shipping and tax.
CREATE OR REPLACE FUNCTION private.espr_place_order(p_checkout_key text, p_items jsonb, p_address jsonb, p_payment_method text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_us boolean := jsonb_typeof(p_address) = 'object' AND p_address->>'country' = 'US';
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
    IF v_user IS NULL THEN RAISE EXCEPTION 'Sign-in required'; END IF;
    IF p_checkout_key IS NULL OR length(p_checkout_key) NOT BETWEEN 8 AND 100 THEN RAISE EXCEPTION 'Invalid checkout key'; END IF;
    IF p_payment_method IS NULL OR p_payment_method NOT IN ('momo','card','cod') OR (v_us AND p_payment_method <> 'card') THEN
        RAISE EXCEPTION 'Invalid payment method';
    END IF;

    PERFORM pg_advisory_xact_lock(hashtext('espr_place_order:' || p_checkout_key));
    SELECT id, user_id INTO v_existing FROM public.orders WHERE checkout_key = p_checkout_key;
    IF FOUND THEN
        IF v_existing.user_id <> v_user THEN RAISE EXCEPTION 'Conflicting checkout'; END IF;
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
    VALUES (v_user, p_checkout_key, 'confirmed', v_currency, v_subtotal, v_shipping, v_tax, v_address, true)
    RETURNING id INTO v_order;

    INSERT INTO public.order_items (order_id, variant_id, product_name, variant_name, sku, quantity, unit_price_pesewas)
    SELECT v_order, v.id, p.name, v.name, v.sku, l.quantity, v.price_pesewas
    FROM jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer) JOIN public.product_variants v ON v.id = l.variant_id JOIN public.products p ON p.id = v.product_id;

    UPDATE public.product_variants v SET stock_quantity = v.stock_quantity - l.quantity, updated_at = now()
    FROM jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer) WHERE l.variant_id = v.id;
    INSERT INTO public.inventory_movements (variant_id, movement_type, quantity_delta, reference_id, idempotency_key, reason, performed_by)
    SELECT l.variant_id, 'sale', -l.quantity, v_order, 'order:' || v_order || ':' || l.variant_id, 'Customer order', v_user
    FROM jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer);

    INSERT INTO public.payment_transactions (order_id, provider, provider_reference, idempotency_key, payment_method, status, currency, amount_pesewas, confirmed_at)
    SELECT v_order, 'simulated', 'SIM-' || upper(substr(replace(v_order::text, '-', ''), 1, 10)), 'pay:' || v_order, p_payment_method,
           CASE WHEN p_payment_method = 'cod' THEN 'pending' ELSE 'succeeded' END,
           v_currency, o.total_pesewas, CASE WHEN p_payment_method = 'cod' THEN NULL ELSE now() END
    FROM public.orders o WHERE o.id = v_order;

    INSERT INTO public.order_events (order_id, status, description, customer_visible, performed_by)
    VALUES (v_order, 'confirmed', CASE WHEN p_payment_method = 'cod' THEN 'Order placed. Pay on delivery.' ELSE 'Order placed and paid.' END, true, v_user);

    RETURN v_order;
END;
$$;

-- 6. Cancellation: unchanged except that the refund carries the payment's currency.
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
    ELSIF FOUND AND v_payment.status IN ('pending','processing') THEN
        UPDATE public.payment_transactions SET status = 'cancelled', updated_at = now() WHERE id = v_payment.id;
    END IF;
END;
$$;

-- Privileges: helpers are internal; the quote, like checkout, needs a session (guest sessions count);
-- checkout and cancellation keep their existing grants (CREATE OR REPLACE keeps them).
REVOKE ALL ON FUNCTION private.espr_order_lines(jsonb) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_us_address(jsonb) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_us_tv_shipping(text, integer) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_ny_tax_rate(text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_us_charges(jsonb, text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_quote_order(jsonb, jsonb) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.espr_quote_order(jsonb, jsonb) TO authenticated;
REVOKE ALL ON FUNCTION public.quote_order(jsonb, jsonb) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.quote_order(jsonb, jsonb) TO authenticated;

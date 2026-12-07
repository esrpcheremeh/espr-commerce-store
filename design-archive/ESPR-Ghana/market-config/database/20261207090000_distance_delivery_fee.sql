-- Distance-based delivery fees (owner decision 2026-12-07): no free delivery; the fee is a base
-- amount plus a rate per road kilometre from the dispatch point in Osu, Accra, like a ride fare.
-- Mirrors src/config/delivery.ts (DELIVERY_ORIGIN, DELIVERY_RATE, REGION_CAPITALS): change both
-- together. Coordinates come from the customer's chosen place; values outside Ghana are ignored
-- and the region capital is used instead.

CREATE FUNCTION private.espr_delivery_fee(p_region text, p_lat double precision, p_lon double precision)
RETURNS bigint
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
    v_lat double precision := p_lat;
    v_lon double precision := p_lon;
    v_a double precision;
    v_km bigint;
    v_fee bigint;
BEGIN
    IF v_lat IS NULL OR v_lon IS NULL OR v_lat < 4.5 OR v_lat > 11.2 OR v_lon < -3.3 OR v_lon > 1.3 THEN
        SELECT c.lat, c.lon INTO v_lat, v_lon FROM (VALUES
            ('Greater Accra', 5.556, -0.2), ('Ashanti', 6.6885, -1.6244), ('Western', 4.899, -1.76),
            ('Western North', 6.21, -2.49), ('Central', 5.105, -1.247), ('Eastern', 6.094, -0.259),
            ('Volta', 6.6, 0.47), ('Oti', 8.07, 0.18), ('Bono', 7.339, -2.326), ('Bono East', 7.59, -1.94),
            ('Ahafo', 6.803, -2.517), ('Northern', 9.403, -0.842), ('Savannah', 9.083, -1.817),
            ('North East', 10.527, -0.369), ('Upper East', 10.786, -0.851), ('Upper West', 10.06, -2.5)
        ) AS c(region, lat, lon) WHERE c.region = p_region;
        IF v_lat IS NULL THEN v_lat := 5.556; v_lon := -0.2; END IF;
    END IF;
    -- Straight-line distance (haversine, km) from Osu (5.556, -0.182) × 1.3 road factor, rounded up.
    v_a := power(sin(radians(v_lat - 5.556) / 2), 2) + cos(radians(5.556)) * cos(radians(v_lat)) * power(sin(radians(v_lon - (-0.182)) / 2), 2);
    v_km := ceil(2 * 6371 * asin(sqrt(v_a)) * 1.3);
    -- GHS 7 base + GHS 1.00/km for the first 20 km + GHS 0.12/km after; whole cedis; GHS 10–120.
    v_fee := 700 + 100 * least(v_km, 20) + 12 * greatest(v_km - 20, 0);
    v_fee := ((v_fee + 99) / 100) * 100;
    RETURN least(greatest(v_fee, 1000), 12000);
END;
$$;

REVOKE ALL ON FUNCTION private.espr_delivery_fee(text, double precision, double precision) FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION private.espr_place_order(p_checkout_key text, p_items jsonb, p_address jsonb, p_payment_method text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_order uuid;
    v_existing record;
    v_address jsonb;
    v_subtotal bigint := 0;
    v_line record;
    v_lines jsonb;
    v_count integer;
    v_regions text[] := ARRAY['Ahafo','Ashanti','Bono','Bono East','Central','Eastern','Greater Accra','North East',
        'Northern','Oti','Savannah','Upper East','Upper West','Volta','Western','Western North'];
BEGIN
    IF v_user IS NULL THEN RAISE EXCEPTION 'Sign-in required'; END IF;
    IF p_checkout_key IS NULL OR length(p_checkout_key) NOT BETWEEN 8 AND 100 THEN RAISE EXCEPTION 'Invalid checkout key'; END IF;
    IF p_payment_method IS NULL OR p_payment_method NOT IN ('momo','card','cod') THEN RAISE EXCEPTION 'Invalid payment method'; END IF;

    PERFORM pg_advisory_xact_lock(hashtext('espr_place_order:' || p_checkout_key));
    SELECT id, user_id INTO v_existing FROM public.orders WHERE checkout_key = p_checkout_key;
    IF FOUND THEN
        IF v_existing.user_id <> v_user THEN RAISE EXCEPTION 'Conflicting checkout'; END IF;
        RETURN v_existing.id;  -- replay of the same checkout
    END IF;

    -- Address: only known fields, trimmed and checked.
    IF jsonb_typeof(p_address) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Invalid address'; END IF;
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

    -- Items: 1-50 lines, quantity 1-20 each after merging duplicates.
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

    -- Lock variants in a fixed order, then check availability against published data.
    PERFORM 1 FROM public.product_variants v JOIN jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer) ON l.variant_id = v.id ORDER BY v.id FOR UPDATE OF v;
    SELECT count(*) INTO v_count
    FROM jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer)
    JOIN public.product_variants v ON v.id = l.variant_id AND v.is_active
    JOIN public.products p ON p.id = v.product_id AND p.status = 'active';
    IF v_count <> jsonb_array_length(v_lines) THEN RAISE EXCEPTION 'Item unavailable'; END IF;
    FOR v_line IN
        SELECT p.name FROM jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer) JOIN public.product_variants v ON v.id = l.variant_id
        JOIN public.products p ON p.id = v.product_id WHERE v.stock_quantity < l.quantity
    LOOP
        RAISE EXCEPTION 'Out of stock: %', v_line.name;
    END LOOP;

    SELECT sum(l.quantity::bigint * v.price_pesewas) INTO v_subtotal
    FROM jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer) JOIN public.product_variants v ON v.id = l.variant_id;

    INSERT INTO public.orders (user_id, checkout_key, status, subtotal_pesewas, delivery_fee_pesewas, delivery_address, is_simulated)
    VALUES (v_user, p_checkout_key, 'confirmed', v_subtotal, private.espr_delivery_fee(v_address->>'region', (v_address->>'lat')::double precision, (v_address->>'lon')::double precision), v_address, true)
    RETURNING id INTO v_order;

    INSERT INTO public.order_items (order_id, variant_id, product_name, variant_name, sku, quantity, unit_price_pesewas)
    SELECT v_order, v.id, p.name, v.name, v.sku, l.quantity, v.price_pesewas
    FROM jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer) JOIN public.product_variants v ON v.id = l.variant_id JOIN public.products p ON p.id = v.product_id;

    UPDATE public.product_variants v SET stock_quantity = v.stock_quantity - l.quantity, updated_at = now()
    FROM jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer) WHERE l.variant_id = v.id;
    INSERT INTO public.inventory_movements (variant_id, movement_type, quantity_delta, reference_id, idempotency_key, reason, performed_by)
    SELECT l.variant_id, 'sale', -l.quantity, v_order, 'order:' || v_order || ':' || l.variant_id, 'Customer order', v_user
    FROM jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer);

    INSERT INTO public.payment_transactions (order_id, provider, provider_reference, idempotency_key, payment_method, status, amount_pesewas, confirmed_at)
    SELECT v_order, 'simulated', 'SIM-' || upper(substr(replace(v_order::text, '-', ''), 1, 10)), 'pay:' || v_order, p_payment_method,
           CASE WHEN p_payment_method = 'cod' THEN 'pending' ELSE 'succeeded' END,
           o.total_pesewas, CASE WHEN p_payment_method = 'cod' THEN NULL ELSE now() END
    FROM public.orders o WHERE o.id = v_order;

    INSERT INTO public.order_events (order_id, status, description, customer_visible, performed_by)
    VALUES (v_order, 'confirmed', CASE WHEN p_payment_method = 'cod' THEN 'Order placed. Pay on delivery.' ELSE 'Order placed and paid.' END, true, v_user);

    RETURN v_order;
END;
$$;

DROP FUNCTION private.espr_delivery_fee(text, bigint);

-- Rollback: restore private.espr_delivery_fee(text, bigint) and private.espr_place_order from
-- 20261206180000, then DROP FUNCTION private.espr_delivery_fee(text, double precision, double precision).

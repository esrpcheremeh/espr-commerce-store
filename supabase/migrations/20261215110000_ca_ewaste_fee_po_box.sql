-- California e-waste fee and the PO-box rule for TVs (HUG_CHOICE_DESIGN_CONSTITUTION.md section 14;
-- owner-approved Phase 1, 2026-12-14: "Yes, start Phase 1 as you recommend").
--
-- 1. California's Covered Electronic Waste Recycling Fee on video display devices (TVs), collected
--    from the customer and remitted to CDTFA. Rates from CDTFA notice L-1023 / CCR 18660.40, effective
--    2026-01-01: $4 (screen under 15"), $5 (15" to under 35"), $6 (35" or larger), per TV. The fee is
--    not sales tax and is shown on its own line. New column orders.recycling_fee_pesewas (cents, as the
--    other money columns) and the total includes it. Other states: 0.
--    Not included: California's battery-embedded product fee (from 2026); which products it covers is
--    a compliance decision for the owner's accountant (recorded in docs/handoffs/STATUS.md).
-- 2. TVs do not ship to PO boxes (approved shipping policy): refused when quoting and when ordering.
-- No new table, grant or policy. Existing orders keep fee 0, so their totals do not change.

ALTER TABLE public.orders ADD COLUMN recycling_fee_pesewas bigint NOT NULL DEFAULT 0 CHECK (recycling_fee_pesewas >= 0);
ALTER TABLE public.orders ALTER COLUMN total_pesewas
    SET EXPRESSION AS (subtotal_pesewas + delivery_fee_pesewas + tax_pesewas + recycling_fee_pesewas - discount_pesewas);

-- True when any line is a TV.
CREATE FUNCTION private.espr_has_tv(p_lines jsonb)
RETURNS boolean LANGUAGE sql STABLE SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1 FROM jsonb_to_recordset(p_lines) AS l(variant_id uuid, quantity integer)
        JOIN public.product_variants v ON v.id = l.variant_id
        JOIN public.products p ON p.id = v.product_id
        JOIN public.categories c ON c.id = p.category_id AND c.slug = 'espr-tvs');
$$;

-- PO Box, P.O. Box, Post Office Box, POB (any case and spacing).
CREATE FUNCTION private.espr_is_po_box(p_line text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$
    SELECT coalesce(p_line, '') ~* '(^|[^a-z])(p[\s.]*o[\s.]*b(ox)?|post\s*office\s*box)([^a-z]|$)';
$$;

-- California e-waste fee for the TVs in an order (cents). Screen size as for TV shipping; unknown = largest band.
CREATE FUNCTION private.espr_us_recycling_fee(p_lines jsonb, p_state text)
RETURNS bigint LANGUAGE sql STABLE SET search_path = ''
AS $$
    SELECT CASE WHEN upper(coalesce(p_state, '')) <> 'CA' THEN 0::bigint ELSE coalesce(sum(l.quantity::bigint *
        CASE WHEN s.inches < 15 THEN 400 WHEN s.inches < 35 THEN 500 ELSE 600 END), 0)::bigint END
    FROM jsonb_to_recordset(p_lines) AS l(variant_id uuid, quantity integer)
    JOIN public.product_variants v ON v.id = l.variant_id
    JOIN public.products p ON p.id = v.product_id
    JOIN public.categories c ON c.id = p.category_id AND c.slug = 'espr-tvs'
    CROSS JOIN LATERAL (SELECT coalesce(substring(v.attributes->>'Screen size' FROM '([0-9]+)')::integer,
                                        substring(v.name FROM '([0-9]+)"')::integer, 999) AS inches) s;
$$;

-- Largest TV screen in an order (inches; 0 when there is no TV). Checkout shows the delivery time for it
-- (US_SHIPPING in src/config/us-policies.ts: parcel up to tvParcelMaxInches, freight above).
CREATE FUNCTION private.espr_largest_tv_inches(p_lines jsonb)
RETURNS integer LANGUAGE sql STABLE SET search_path = ''
AS $$
    SELECT coalesce(max(coalesce(substring(v.attributes->>'Screen size' FROM '([0-9]+)')::integer,
                                 substring(v.name FROM '([0-9]+)"')::integer, 999)), 0)
    FROM jsonb_to_recordset(p_lines) AS l(variant_id uuid, quantity integer)
    JOIN public.product_variants v ON v.id = l.variant_id
    JOIN public.products p ON p.id = v.product_id
    JOIN public.categories c ON c.id = p.category_id AND c.slug = 'espr-tvs';
$$;

CREATE OR REPLACE FUNCTION private.espr_quote_order(p_items jsonb, p_address jsonb)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_lines jsonb := private.espr_order_lines(p_items);
    v_state text := upper(btrim(p_address->>'region'));
    v_zip text := btrim(p_address->>'postal_code');
    v_count integer;
    v_fee bigint;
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
    IF private.espr_has_tv(v_lines) AND private.espr_is_po_box(p_address->>'address_line') THEN
        RAISE EXCEPTION 'TVs do not ship to PO boxes';
    END IF;
    SELECT * INTO q FROM private.espr_us_charges(v_lines, v_state, v_zip);
    v_fee := private.espr_us_recycling_fee(v_lines, v_state);
    RETURN jsonb_build_object('currency', 'USD', 'subtotal', q.subtotal, 'shipping', q.shipping, 'tax', q.tax,
                              'recyclingFee', v_fee, 'total', q.subtotal + q.shipping + q.tax + v_fee,
                              'tvInches', private.espr_largest_tv_inches(v_lines));
END;
$$;

CREATE OR REPLACE FUNCTION private.espr_create_order(p_user uuid, p_checkout_key text, p_items jsonb, p_address jsonb, p_payment_method text, p_stripe boolean, p_simulated boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $fn$
DECLARE
    v_us boolean := coalesce(jsonb_typeof(p_address) = 'object' AND p_address->>'country' = 'US', false);
    v_currency text;
    v_order uuid;
    v_existing record;
    v_address jsonb;
    v_subtotal bigint := 0;
    v_shipping bigint := 0;
    v_tax bigint := 0;
    v_fee bigint := 0;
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
        IF private.espr_has_tv(v_lines) AND private.espr_is_po_box(v_address->>'address_line') THEN
            RAISE EXCEPTION 'TVs do not ship to PO boxes';
        END IF;
        SELECT * INTO v_quote FROM private.espr_us_charges(v_lines, v_address->>'region', v_address->>'postal_code');
        v_subtotal := v_quote.subtotal; v_shipping := v_quote.shipping; v_tax := v_quote.tax;
        v_fee := private.espr_us_recycling_fee(v_lines, v_address->>'region');
    ELSE
        SELECT sum(l.quantity::bigint * v.price_pesewas) INTO v_subtotal
        FROM jsonb_to_recordset(v_lines) AS l(variant_id uuid, quantity integer) JOIN public.product_variants v ON v.id = l.variant_id;
        v_shipping := private.espr_delivery_fee(v_address->>'region', (v_address->>'lat')::double precision, (v_address->>'lon')::double precision);
    END IF;

    INSERT INTO public.orders (user_id, checkout_key, status, currency, subtotal_pesewas, delivery_fee_pesewas, tax_pesewas, recycling_fee_pesewas, delivery_address, is_simulated)
    VALUES (p_user, p_checkout_key, CASE WHEN p_stripe THEN 'pending' ELSE 'confirmed' END, v_currency, v_subtotal, v_shipping, v_tax, v_fee, v_address, p_simulated)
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
$fn$;

-- Receipts show the fee (column added at the end; same columns otherwise, still security_invoker).
CREATE OR REPLACE VIEW public.v_order_receipt WITH (security_invoker = true) AS
SELECT o.id AS order_id, o.order_number, o.user_id, o.status, o.created_at, o.delivery_address, o.currency,
       o.subtotal_pesewas, o.delivery_fee_pesewas, o.discount_pesewas, o.tax_pesewas, o.total_pesewas,
       i.product_name, i.variant_name, i.sku, i.quantity, i.unit_price_pesewas, i.line_total_pesewas,
       o.recycling_fee_pesewas
FROM public.orders o JOIN public.order_items i ON i.order_id = o.id;

REVOKE ALL ON FUNCTION private.espr_has_tv(jsonb) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_is_po_box(text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_largest_tv_inches(jsonb) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_us_recycling_fee(jsonb, text) FROM PUBLIC, anon, authenticated, service_role;

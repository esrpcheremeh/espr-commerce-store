-- APPROVED by owner 2026-12-06 ("approve database plan").
-- Orders in the database (simulated payments), starter catalogue, and a one-click starter reset.
--
-- Design (follows 20261206120200: private SECURITY DEFINER routines with explicit checks, exposed
-- only through SECURITY INVOKER wrappers in public; no direct client writes to orders, payments,
-- stock or the ledger; RLS stays default-deny):
--  * products.is_starter marks the 20 starter products so they can be removed in one action.
--  * orders.is_simulated marks orders whose payments are simulated (no money moves). Every order is
--    simulated until a payment provider is connected; the reset action removes them.
--  * place_order re-prices from the database, validates the address, checks and deducts stock with
--    ledger rows ('sale'), records a simulated payment (or a pending pay-on-delivery payment) and the
--    first order event, in one transaction. Idempotent per checkout key.
--  * progress_my_orders moves simulated orders forward on a fast clock (1/3/6 minutes) with
--    back-dated events; customers advance only their own orders, admins all simulated orders.
--  * cancel_my_order cancels before dispatch, restocks ('cancellation') and records a refund.
--  * remove_starter_data (owner/admin) deletes simulated orders and starter products.
--  * Customers may read payment rows of their own orders (method, status, amount; no card data).
-- Delivery fees mirror src/config/delivery.ts; keep both in step.

ALTER TABLE public.products ADD COLUMN is_starter boolean NOT NULL DEFAULT false;
ALTER TABLE public.orders ADD COLUMN is_simulated boolean NOT NULL DEFAULT false;

CREATE POLICY payment_transactions_read_own ON public.payment_transactions AS PERMISSIVE FOR SELECT TO authenticated
    USING ((EXISTS ( SELECT 1 FROM public.orders o
      WHERE ((o.id = payment_transactions.order_id) AND (o.user_id = ( SELECT auth.uid() AS uid))))));

-- Delivery fee in pesewas by Ghana region (zones in src/config/delivery.ts).
CREATE FUNCTION private.espr_delivery_fee(p_region text, p_subtotal bigint)
RETURNS bigint
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
    SELECT CASE
        WHEN p_subtotal >= 100000 THEN 0::bigint
        WHEN p_region = 'Greater Accra' THEN 2500::bigint
        WHEN p_region IN ('Ashanti','Central','Eastern','Western','Western North','Volta','Bono','Bono East','Ahafo','Oti') THEN 4500::bigint
        ELSE 6500::bigint
    END;
$$;

CREATE FUNCTION private.espr_place_order(p_checkout_key text, p_items jsonb, p_address jsonb, p_payment_method text)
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
    VALUES (v_user, p_checkout_key, 'confirmed', v_subtotal, private.espr_delivery_fee(v_address->>'region', v_subtotal), v_address, true)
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

-- Moves simulated orders forward: being prepared after 1 minute, out for delivery after 3,
-- delivered after 6 (pay on delivery is collected at delivery).
CREATE FUNCTION private.espr_progress_orders()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_admin boolean := private.espr_is_admin();
    v_order record;
    v_step record;
    v_rank integer;
    v_changed integer := 0;
BEGIN
    IF v_user IS NULL THEN RAISE EXCEPTION 'Sign-in required'; END IF;
    FOR v_order IN
        SELECT id, status, created_at FROM public.orders
        WHERE is_simulated AND status IN ('confirmed','processing','shipped')
          AND (v_admin OR user_id = v_user)
        ORDER BY id FOR UPDATE
    LOOP
        v_rank := array_position(ARRAY['confirmed','processing','shipped','delivered'], v_order.status);
        FOR v_step IN
            SELECT * FROM (VALUES (2, 'processing', 1, 'Being prepared'), (3, 'shipped', 3, 'Out for delivery'), (4, 'delivered', 6, 'Delivered'))
                AS s(rank, status, minutes, description)
            WHERE s.rank > v_rank AND v_order.created_at + make_interval(mins => s.minutes) <= now()
            ORDER BY s.rank
        LOOP
            INSERT INTO public.order_events (order_id, status, description, customer_visible, created_at)
            VALUES (v_order.id, v_step.status, v_step.description, true, v_order.created_at + make_interval(mins => v_step.minutes));
            UPDATE public.orders SET status = v_step.status, updated_at = now() WHERE id = v_order.id;
            IF v_step.status = 'delivered' THEN
                UPDATE public.payment_transactions SET status = 'succeeded', confirmed_at = v_order.created_at + make_interval(mins => 6), updated_at = now()
                WHERE order_id = v_order.id AND transaction_type = 'payment' AND status = 'pending';
            END IF;
            v_changed := v_changed + 1;
        END LOOP;
    END LOOP;
    RETURN v_changed;
END;
$$;

CREATE FUNCTION private.espr_cancel_order(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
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
        INSERT INTO public.payment_transactions (order_id, provider, provider_reference, idempotency_key, payment_method, transaction_type, status, amount_pesewas, parent_transaction_id, confirmed_at)
        VALUES (p_order_id, v_payment.provider, v_payment.provider_reference || '-R', 'refund:' || p_order_id, v_payment.payment_method, 'refund', 'succeeded', v_payment.amount_pesewas, v_payment.id, now());
    ELSIF FOUND AND v_payment.status IN ('pending','processing') THEN
        UPDATE public.payment_transactions SET status = 'cancelled', updated_at = now() WHERE id = v_payment.id;
    END IF;
END;
$$;

-- Owner/admin: remove all simulated orders and the starter products in one step.
-- Starter products that a real (non-simulated) order refers to are archived instead of deleted.
CREATE FUNCTION private.espr_remove_starter_data()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_sim uuid[];
    v_keep uuid[];
    v_drop uuid[];
    v_orders integer;
    v_deleted integer;
    v_archived integer;
BEGIN
    IF auth.uid() IS NULL OR NOT private.espr_is_admin() THEN RAISE EXCEPTION 'Unauthorized'; END IF;

    SELECT coalesce(array_agg(id), '{}') INTO v_sim FROM public.orders WHERE is_simulated;
    v_orders := cardinality(v_sim);
    DELETE FROM public.order_events WHERE order_id = ANY (v_sim);
    DELETE FROM public.payment_transactions WHERE order_id = ANY (v_sim) AND parent_transaction_id IS NOT NULL;
    DELETE FROM public.payment_transactions WHERE order_id = ANY (v_sim);
    DELETE FROM public.order_items WHERE order_id = ANY (v_sim);
    DELETE FROM public.inventory_movements WHERE reference_id = ANY (v_sim);
    DELETE FROM public.orders WHERE id = ANY (v_sim);

    -- Starter products still referenced by a real order are archived; the rest are deleted.
    SELECT coalesce(array_agg(p.id), '{}') INTO v_keep FROM public.products p
    WHERE p.is_starter AND EXISTS (SELECT 1 FROM public.order_items i JOIN public.product_variants v ON v.id = i.variant_id WHERE v.product_id = p.id);
    SELECT coalesce(array_agg(p.id), '{}') INTO v_drop FROM public.products p WHERE p.is_starter AND NOT (p.id = ANY (v_keep));
    v_archived := cardinality(v_keep);
    UPDATE public.products SET status = 'archived', updated_at = now() WHERE id = ANY (v_keep);
    UPDATE public.product_variants SET is_active = false, updated_at = now() WHERE product_id = ANY (v_keep);
    DELETE FROM public.cart_items WHERE variant_id IN (SELECT id FROM public.product_variants WHERE product_id = ANY (v_drop));
    DELETE FROM public.inventory_movements WHERE variant_id IN (SELECT id FROM public.product_variants WHERE product_id = ANY (v_drop));
    DELETE FROM public.product_images WHERE product_id = ANY (v_drop);
    DELETE FROM public.product_variants WHERE product_id = ANY (v_drop);
    DELETE FROM public.products WHERE id = ANY (v_drop);
    v_deleted := cardinality(v_drop);
    -- Starter category photos go with the starter products; categories stay for real products.
    UPDATE public.categories SET image_path = NULL WHERE image_path LIKE '/preview/products/%';

    RETURN jsonb_build_object('orders_removed', v_orders, 'products_removed', v_deleted, 'products_archived', v_archived);
END;
$$;

REVOKE ALL ON FUNCTION private.espr_delivery_fee(text, bigint) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_place_order(text, jsonb, jsonb, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_progress_orders() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_cancel_order(uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_remove_starter_data() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.espr_place_order(text, jsonb, jsonb, text) TO authenticated;
GRANT EXECUTE ON FUNCTION private.espr_progress_orders() TO authenticated;
GRANT EXECUTE ON FUNCTION private.espr_cancel_order(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.espr_remove_starter_data() TO authenticated;

-- Public entry points (SECURITY INVOKER; add no privileges of their own).
CREATE FUNCTION public.place_order(p_checkout_key text, p_items jsonb, p_address jsonb, p_payment_method text)
RETURNS uuid LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.espr_place_order(p_checkout_key, p_items, p_address, p_payment_method); $$;
CREATE FUNCTION public.progress_my_orders()
RETURNS integer LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.espr_progress_orders(); $$;
CREATE FUNCTION public.cancel_my_order(p_order_id uuid)
RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.espr_cancel_order(p_order_id); $$;
CREATE FUNCTION public.remove_starter_data()
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.espr_remove_starter_data(); $$;

REVOKE ALL ON FUNCTION public.place_order(text, jsonb, jsonb, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.progress_my_orders() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.cancel_my_order(uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.remove_starter_data() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.place_order(text, jsonb, jsonb, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.progress_my_orders() TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_my_order(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_starter_data() TO authenticated;

-- Starter catalogue (generated from src/features/catalog/fixtures.ts). Idempotent.
INSERT INTO public.categories (name, slug, description, image_path, is_active, sort_order) VALUES
  ('Electronics', 'electronics', 'Phones, computers, audio and wearables.', '/preview/products/laptop.jpg', true, 1),
  ('Home & Living', 'home-living', 'Furniture, lighting, kitchen and bedding.', '/preview/products/fabric-sofa.jpg', true, 2),
  ('Fashion', 'fashion', 'Clothing, shoes and bags.', '/preview/products/chambray-shirt.jpg', true, 3),
  ('Beauty', 'beauty', 'Make-up, fragrance and skin care.', '/preview/products/lipstick.jpg', true, 4),
  ('Groceries', 'groceries', 'Pantry staples and fresh food.', '/preview/products/tomatoes.jpg', true, 5)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (category_id, name, slug, description, brand, status, is_starter)
SELECT c.id, s.name, s.slug, s.description, NULL, 'active', true
FROM (VALUES
  ('electronics', 'Wireless Headphones (Bluetooth)', 'wireless-headphones-bluetooth', 'Over-ear Bluetooth headphones with soft cushions and up to 30 hours of battery life.'),
  ('electronics', 'Smartphone – 128GB (4G)', 'smartphone-128gb-4g', '4G smartphone with a 6.5-inch display, 128 GB storage and dual SIM.'),
  ('electronics', 'Laptop – 14" (8GB RAM, 256GB SSD)', 'laptop-14-8gb-256gb', 'Slim 14-inch laptop for work and school, with 8 GB RAM and a 256 GB SSD.'),
  ('electronics', 'Smart Watch (Fitness & Calls)', 'smart-watch-fitness-calls', 'Smart watch with heart-rate and step tracking, notifications and Bluetooth calls.'),
  ('home-living', '3-Seater Fabric Sofa', 'three-seater-fabric-sofa', 'Comfortable three-seater sofa with durable fabric and solid wooden legs.'),
  ('home-living', 'Bedside Table Lamp', 'bedside-table-lamp', 'Table lamp with a fabric shade and warm light for bedrooms and living rooms.'),
  ('home-living', 'Enamelled Cast Iron Casserole Pot 4 L', 'cast-iron-casserole-pot-4l', 'Heavy enamelled cast iron pot with lid for stews, soups and jollof. Works on gas and electric stoves.'),
  ('home-living', 'Cotton Bedsheet Set (Double)', 'cotton-bedsheet-set-double', 'Soft cotton bedsheet set with two pillowcases.'),
  ('fashion', 'Men''s Chambray Shirt', 'mens-chambray-shirt', 'Light cotton chambray shirt for work and weekends.'),
  ('fashion', 'Women''s Floral Print Dress', 'womens-floral-print-dress', 'Red midi dress in a floral print with a fitted waist.'),
  ('fashion', 'Canvas Low-Top Sneakers', 'canvas-low-top-sneakers', 'Everyday canvas sneakers with a cushioned rubber sole.'),
  ('fashion', 'Canvas Backpack', 'canvas-backpack', 'Hard-wearing canvas backpack with a padded laptop sleeve.'),
  ('beauty', 'Matte Lipstick', 'matte-lipstick', 'Long-lasting matte lipstick in a soft nude-pink shade.'),
  ('beauty', 'Eau de Parfum 100 ml', 'eau-de-parfum-100ml', 'Warm amber fragrance in a 100 ml glass bottle.'),
  ('beauty', 'Moisturising Body Cream 250 ml', 'moisturising-body-cream-250ml', 'Rich, fast-absorbing body cream for soft, hydrated skin.'),
  ('beauty', 'Vitamin C Face Serum 30 ml', 'vitamin-c-face-serum-30ml', 'Brightening face serum in an amber glass dropper bottle.'),
  ('groceries', 'Jasmine Rice 5 kg', 'jasmine-rice-5kg', 'Fragrant long-grain jasmine rice in a resealable bag.'),
  ('groceries', 'Extra Virgin Olive Oil 1 L', 'extra-virgin-olive-oil-1l', 'Cold-pressed olive oil for cooking and salads.'),
  ('groceries', 'Fresh Tomatoes (1 kg)', 'fresh-tomatoes-1kg', 'Ripe, locally grown tomatoes.'),
  ('groceries', 'Ground Coffee 250 g', 'ground-coffee-250g', 'Medium-roast ground coffee for espresso and filter.')
) AS s(category_slug, name, slug, description)
JOIN public.categories c ON c.slug = s.category_slug
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.product_variants (product_id, sku, name, price_pesewas, compare_at_price_pesewas, stock_quantity, is_active)
SELECT p.id, s.sku, s.name, s.price, s.compare_at, s.stock, true
FROM (VALUES
  ('wireless-headphones-bluetooth', 'ESPR-001-1', 'Black', 45000, 50000, 25),
  ('smartphone-128gb-4g', 'ESPR-002-1', '128GB', 165000, 179900, 25),
  ('laptop-14-8gb-256gb', 'ESPR-003-1', '8GB / 256GB', 420000, NULL::bigint, 25),
  ('smart-watch-fitness-calls', 'ESPR-004-1', 'Silicone strap', 65000, NULL::bigint, 25),
  ('smart-watch-fitness-calls', 'ESPR-004-2', 'Metal strap', 72000, NULL::bigint, 25),
  ('three-seater-fabric-sofa', 'ESPR-005-1', 'Green', 580000, NULL::bigint, 25),
  ('bedside-table-lamp', 'ESPR-006-1', 'Standard', 28000, NULL::bigint, 25),
  ('cast-iron-casserole-pot-4l', 'ESPR-007-1', 'Orange', 75000, 89000, 25),
  ('cotton-bedsheet-set-double', 'ESPR-008-1', 'Double', 32000, NULL::bigint, 0),
  ('mens-chambray-shirt', 'ESPR-009-1', 'M', 18000, NULL::bigint, 25),
  ('mens-chambray-shirt', 'ESPR-009-2', 'L', 18000, NULL::bigint, 25),
  ('mens-chambray-shirt', 'ESPR-009-3', 'XL', 18000, NULL::bigint, 0),
  ('womens-floral-print-dress', 'ESPR-010-1', 'Standard', 35000, NULL::bigint, 25),
  ('canvas-low-top-sneakers', 'ESPR-011-1', 'Burgundy', 52000, 60000, 25),
  ('canvas-backpack', 'ESPR-012-1', 'Standard', 26000, NULL::bigint, 25),
  ('matte-lipstick', 'ESPR-013-1', 'Nude pink', 8500, NULL::bigint, 25),
  ('eau-de-parfum-100ml', 'ESPR-014-1', '100 ml', 65000, NULL::bigint, 25),
  ('moisturising-body-cream-250ml', 'ESPR-015-1', '250 ml', 6500, NULL::bigint, 25),
  ('vitamin-c-face-serum-30ml', 'ESPR-016-1', '30 ml', 12000, NULL::bigint, 25),
  ('jasmine-rice-5kg', 'ESPR-017-1', '5 kg', 16500, NULL::bigint, 25),
  ('extra-virgin-olive-oil-1l', 'ESPR-018-1', '1 L', 14500, NULL::bigint, 25),
  ('fresh-tomatoes-1kg', 'ESPR-019-1', '1 kg', 3500, NULL::bigint, 25),
  ('ground-coffee-250g', 'ESPR-020-1', '250 g', 9500, 11000, 25)
) AS s(product_slug, sku, name, price, compare_at, stock)
JOIN public.products p ON p.slug = s.product_slug
ON CONFLICT (sku) DO NOTHING;

INSERT INTO public.product_images (product_id, storage_path, alt_text, sort_order, is_primary)
SELECT p.id, s.path, p.name, 0, true
FROM (VALUES
  ('wireless-headphones-bluetooth', '/preview/products/wireless-headphones.jpg'),
  ('smartphone-128gb-4g', '/preview/products/smartphone.jpg'),
  ('laptop-14-8gb-256gb', '/preview/products/laptop.jpg'),
  ('smart-watch-fitness-calls', '/preview/products/smart-watch.jpg'),
  ('three-seater-fabric-sofa', '/preview/products/fabric-sofa.jpg'),
  ('bedside-table-lamp', '/preview/products/table-lamp.jpg'),
  ('cast-iron-casserole-pot-4l', '/preview/products/casserole-pot.jpg'),
  ('cotton-bedsheet-set-double', '/preview/products/bedsheet-set.jpg'),
  ('mens-chambray-shirt', '/preview/products/chambray-shirt.jpg'),
  ('womens-floral-print-dress', '/preview/products/print-dress.jpg'),
  ('canvas-low-top-sneakers', '/preview/products/canvas-sneakers.jpg'),
  ('canvas-backpack', '/preview/products/canvas-backpack.jpg'),
  ('matte-lipstick', '/preview/products/lipstick.jpg'),
  ('eau-de-parfum-100ml', '/preview/products/perfume.jpg'),
  ('moisturising-body-cream-250ml', '/preview/products/body-cream.jpg'),
  ('vitamin-c-face-serum-30ml', '/preview/products/face-serum.jpg'),
  ('jasmine-rice-5kg', '/preview/products/rice.jpg'),
  ('extra-virgin-olive-oil-1l', '/preview/products/olive-oil.jpg'),
  ('fresh-tomatoes-1kg', '/preview/products/tomatoes.jpg'),
  ('ground-coffee-250g', '/preview/products/coffee.jpg')
) AS s(product_slug, path)
JOIN public.products p ON p.slug = s.product_slug
ON CONFLICT (storage_path) DO NOTHING;

-- Rollback (forward fix): SELECT public.remove_starter_data() as an admin; then
-- DROP FUNCTION public.{place_order,progress_my_orders,cancel_my_order,remove_starter_data} and the
-- private.espr_* functions above; DROP POLICY payment_transactions_read_own ON public.payment_transactions;
-- ALTER TABLE public.products DROP COLUMN is_starter; ALTER TABLE public.orders DROP COLUMN is_simulated.

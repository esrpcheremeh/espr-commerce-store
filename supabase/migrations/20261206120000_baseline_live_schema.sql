-- ESPR baseline: schema-only snapshot of live Supabase project `esrp`.
-- Generated 2026-12-06 from the live catalog with read-only queries; no data included.
-- STATUS: PROPOSED, NOT APPLIED, NOT RECORDED. Production already contains these objects.
-- Do NOT run `supabase db push` against production with this file. After owner approval it is
-- recorded as applied in `supabase_migrations.schema_migrations` from a cloud session; it is never executed there.
-- Platform-managed objects (auth, storage, extensions, Supabase default privileges) are not recreated.

SET check_function_bodies = false;
SET client_min_messages = warning;

-- Schemas -------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated, service_role;
GRANT USAGE ON SCHEMA private TO authenticated;

-- Tables --------------------------------------------------------------------
CREATE TABLE public.cart_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    cart_id uuid NOT NULL,
    variant_id uuid NOT NULL,
    quantity integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.carts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.categories (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    parent_id uuid,
    name text NOT NULL,
    slug text NOT NULL,
    description text,
    image_path text,
    is_active boolean DEFAULT false NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.customer_addresses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    recipient_name text NOT NULL,
    phone text NOT NULL,
    region text NOT NULL,
    city text NOT NULL,
    address_line text NOT NULL,
    digital_address text,
    country_code text DEFAULT 'GH'::text NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.inventory_movements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    variant_id uuid NOT NULL,
    movement_type text NOT NULL,
    quantity_delta integer NOT NULL,
    reference_id uuid,
    idempotency_key text NOT NULL,
    reason text,
    performed_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.order_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_id uuid NOT NULL,
    status text NOT NULL,
    description text,
    customer_visible boolean DEFAULT false NOT NULL,
    performed_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.order_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_id uuid NOT NULL,
    variant_id uuid NOT NULL,
    product_name text NOT NULL,
    variant_name text NOT NULL,
    sku text NOT NULL,
    quantity integer NOT NULL,
    unit_price_pesewas bigint NOT NULL,
    line_total_pesewas bigint GENERATED ALWAYS AS ((quantity * unit_price_pesewas)) STORED,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.orders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_number bigint GENERATED ALWAYS AS IDENTITY,
    user_id uuid NOT NULL,
    cart_id uuid,
    checkout_key text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    currency text DEFAULT 'GHS'::text NOT NULL,
    subtotal_pesewas bigint NOT NULL,
    delivery_fee_pesewas bigint DEFAULT 0 NOT NULL,
    discount_pesewas bigint DEFAULT 0 NOT NULL,
    tax_pesewas bigint DEFAULT 0 NOT NULL,
    total_pesewas bigint GENERATED ALWAYS AS ((((subtotal_pesewas + delivery_fee_pesewas) + tax_pesewas) - discount_pesewas)) STORED,
    delivery_address jsonb NOT NULL,
    customer_note text,
    tracking_number text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.payment_transactions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_id uuid NOT NULL,
    provider text NOT NULL,
    provider_reference text,
    idempotency_key text NOT NULL,
    payment_method text NOT NULL,
    transaction_type text DEFAULT 'payment'::text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    amount_pesewas bigint NOT NULL,
    currency text DEFAULT 'GHS'::text NOT NULL,
    parent_transaction_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    confirmed_at timestamp with time zone,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.product_images (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    product_id uuid NOT NULL,
    storage_path text NOT NULL,
    alt_text text,
    sort_order integer DEFAULT 0 NOT NULL,
    is_primary boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.product_variants (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    product_id uuid NOT NULL,
    sku text NOT NULL,
    barcode text,
    name text DEFAULT 'Default'::text NOT NULL,
    attributes jsonb DEFAULT '{}'::jsonb NOT NULL,
    price_pesewas bigint NOT NULL,
    compare_at_price_pesewas bigint,
    currency text DEFAULT 'GHS'::text NOT NULL,
    stock_quantity integer DEFAULT 0 NOT NULL,
    low_stock_threshold integer DEFAULT 5 NOT NULL,
    is_active boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.products (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    category_id uuid NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    description text,
    brand text,
    status text DEFAULT 'draft'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.profiles (
    id uuid NOT NULL,
    full_name text DEFAULT ''::text NOT NULL,
    phone text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.store_settings (
    key text NOT NULL,
    value jsonb NOT NULL,
    description text,
    is_public boolean DEFAULT false NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.user_roles (
    user_id uuid NOT NULL,
    role text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

-- Primary keys, unique and check constraints --------------------------------
ALTER TABLE public.cart_items ADD CONSTRAINT cart_items_quantity_check CHECK ((quantity > 0));
ALTER TABLE public.cart_items ADD CONSTRAINT cart_items_pkey PRIMARY KEY (id);
ALTER TABLE public.cart_items ADD CONSTRAINT cart_items_cart_id_variant_id_key UNIQUE (cart_id, variant_id);
ALTER TABLE public.carts ADD CONSTRAINT carts_status_check CHECK ((status = ANY (ARRAY['active'::text, 'converted'::text, 'abandoned'::text])));
ALTER TABLE public.carts ADD CONSTRAINT carts_pkey PRIMARY KEY (id);
ALTER TABLE public.categories ADD CONSTRAINT categories_check CHECK ((parent_id IS DISTINCT FROM id));
ALTER TABLE public.categories ADD CONSTRAINT categories_pkey PRIMARY KEY (id);
ALTER TABLE public.categories ADD CONSTRAINT categories_slug_key UNIQUE (slug);
ALTER TABLE public.customer_addresses ADD CONSTRAINT customer_addresses_country_code_check CHECK ((country_code = 'GH'::text));
ALTER TABLE public.customer_addresses ADD CONSTRAINT customer_addresses_pkey PRIMARY KEY (id);
ALTER TABLE public.inventory_movements ADD CONSTRAINT inventory_movements_check CHECK (((movement_type = 'adjustment'::text) OR ((movement_type = ANY (ARRAY['restock'::text, 'return'::text, 'cancellation'::text])) AND (quantity_delta > 0)) OR ((movement_type = ANY (ARRAY['sale'::text, 'damage'::text])) AND (quantity_delta < 0))));
ALTER TABLE public.inventory_movements ADD CONSTRAINT inventory_movements_movement_type_check CHECK ((movement_type = ANY (ARRAY['restock'::text, 'sale'::text, 'return'::text, 'adjustment'::text, 'damage'::text, 'cancellation'::text])));
ALTER TABLE public.inventory_movements ADD CONSTRAINT inventory_movements_quantity_delta_check CHECK ((quantity_delta <> 0));
ALTER TABLE public.inventory_movements ADD CONSTRAINT inventory_movements_pkey PRIMARY KEY (id);
ALTER TABLE public.inventory_movements ADD CONSTRAINT inventory_movements_idempotency_key_key UNIQUE (idempotency_key);
ALTER TABLE public.order_events ADD CONSTRAINT order_events_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'confirmed'::text, 'processing'::text, 'shipped'::text, 'delivered'::text, 'cancelled'::text])));
ALTER TABLE public.order_events ADD CONSTRAINT order_events_pkey PRIMARY KEY (id);
ALTER TABLE public.order_items ADD CONSTRAINT order_items_quantity_check CHECK ((quantity > 0));
ALTER TABLE public.order_items ADD CONSTRAINT order_items_unit_price_pesewas_check CHECK ((unit_price_pesewas >= 0));
ALTER TABLE public.order_items ADD CONSTRAINT order_items_pkey PRIMARY KEY (id);
ALTER TABLE public.order_items ADD CONSTRAINT order_items_order_id_variant_id_key UNIQUE (order_id, variant_id);
ALTER TABLE public.orders ADD CONSTRAINT orders_check CHECK ((discount_pesewas <= subtotal_pesewas));
ALTER TABLE public.orders ADD CONSTRAINT orders_currency_check CHECK ((currency = 'GHS'::text));
ALTER TABLE public.orders ADD CONSTRAINT orders_delivery_address_check CHECK ((jsonb_typeof(delivery_address) = 'object'::text));
ALTER TABLE public.orders ADD CONSTRAINT orders_delivery_fee_pesewas_check CHECK ((delivery_fee_pesewas >= 0));
ALTER TABLE public.orders ADD CONSTRAINT orders_discount_pesewas_check CHECK ((discount_pesewas >= 0));
ALTER TABLE public.orders ADD CONSTRAINT orders_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'confirmed'::text, 'processing'::text, 'shipped'::text, 'delivered'::text, 'cancelled'::text])));
ALTER TABLE public.orders ADD CONSTRAINT orders_subtotal_pesewas_check CHECK ((subtotal_pesewas >= 0));
ALTER TABLE public.orders ADD CONSTRAINT orders_tax_pesewas_check CHECK ((tax_pesewas >= 0));
ALTER TABLE public.orders ADD CONSTRAINT orders_pkey PRIMARY KEY (id);
ALTER TABLE public.orders ADD CONSTRAINT orders_cart_id_key UNIQUE (cart_id);
ALTER TABLE public.orders ADD CONSTRAINT orders_checkout_key_key UNIQUE (checkout_key);
ALTER TABLE public.orders ADD CONSTRAINT orders_order_number_key UNIQUE (order_number);
ALTER TABLE public.payment_transactions ADD CONSTRAINT payment_transactions_amount_pesewas_check CHECK ((amount_pesewas > 0));
ALTER TABLE public.payment_transactions ADD CONSTRAINT payment_transactions_check CHECK ((((transaction_type = 'payment'::text) AND (parent_transaction_id IS NULL)) OR ((transaction_type = 'refund'::text) AND (parent_transaction_id IS NOT NULL))));
ALTER TABLE public.payment_transactions ADD CONSTRAINT payment_transactions_currency_check CHECK ((currency = 'GHS'::text));
ALTER TABLE public.payment_transactions ADD CONSTRAINT payment_transactions_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'processing'::text, 'succeeded'::text, 'failed'::text, 'cancelled'::text])));
ALTER TABLE public.payment_transactions ADD CONSTRAINT payment_transactions_transaction_type_check CHECK ((transaction_type = ANY (ARRAY['payment'::text, 'refund'::text])));
ALTER TABLE public.payment_transactions ADD CONSTRAINT payment_transactions_pkey PRIMARY KEY (id);
ALTER TABLE public.payment_transactions ADD CONSTRAINT payment_transactions_idempotency_key_key UNIQUE (idempotency_key);
ALTER TABLE public.payment_transactions ADD CONSTRAINT payment_transactions_provider_provider_reference_key UNIQUE (provider, provider_reference);
ALTER TABLE public.product_images ADD CONSTRAINT product_images_pkey PRIMARY KEY (id);
ALTER TABLE public.product_images ADD CONSTRAINT product_images_storage_path_key UNIQUE (storage_path);
ALTER TABLE public.product_variants ADD CONSTRAINT product_variants_attributes_check CHECK ((jsonb_typeof(attributes) = 'object'::text));
ALTER TABLE public.product_variants ADD CONSTRAINT product_variants_check CHECK ((compare_at_price_pesewas >= price_pesewas));
ALTER TABLE public.product_variants ADD CONSTRAINT product_variants_currency_check CHECK ((currency = 'GHS'::text));
ALTER TABLE public.product_variants ADD CONSTRAINT product_variants_low_stock_threshold_check CHECK ((low_stock_threshold >= 0));
ALTER TABLE public.product_variants ADD CONSTRAINT product_variants_price_pesewas_check CHECK ((price_pesewas >= 0));
ALTER TABLE public.product_variants ADD CONSTRAINT product_variants_stock_quantity_check CHECK ((stock_quantity >= 0));
ALTER TABLE public.product_variants ADD CONSTRAINT product_variants_pkey PRIMARY KEY (id);
ALTER TABLE public.product_variants ADD CONSTRAINT product_variants_barcode_key UNIQUE (barcode);
ALTER TABLE public.product_variants ADD CONSTRAINT product_variants_sku_key UNIQUE (sku);
ALTER TABLE public.products ADD CONSTRAINT products_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'active'::text, 'archived'::text])));
ALTER TABLE public.products ADD CONSTRAINT products_pkey PRIMARY KEY (id);
ALTER TABLE public.products ADD CONSTRAINT products_slug_key UNIQUE (slug);
ALTER TABLE public.profiles ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);
ALTER TABLE public.store_settings ADD CONSTRAINT store_settings_pkey PRIMARY KEY (key);
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_role_check CHECK ((role = ANY (ARRAY['owner'::text, 'admin'::text, 'staff'::text, 'customer'::text])));
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_pkey PRIMARY KEY (user_id, role);

-- Foreign keys ---------------------------------------------------------------
ALTER TABLE public.cart_items ADD CONSTRAINT cart_items_cart_id_fkey FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE;
ALTER TABLE public.cart_items ADD CONSTRAINT cart_items_variant_id_fkey FOREIGN KEY (variant_id) REFERENCES product_variants(id);
ALTER TABLE public.carts ADD CONSTRAINT carts_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE public.categories ADD CONSTRAINT categories_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE RESTRICT;
ALTER TABLE public.customer_addresses ADD CONSTRAINT customer_addresses_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE public.inventory_movements ADD CONSTRAINT inventory_movements_performed_by_fkey FOREIGN KEY (performed_by) REFERENCES profiles(id) ON DELETE SET NULL;
ALTER TABLE public.inventory_movements ADD CONSTRAINT inventory_movements_variant_id_fkey FOREIGN KEY (variant_id) REFERENCES product_variants(id);
ALTER TABLE public.order_events ADD CONSTRAINT order_events_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE RESTRICT;
ALTER TABLE public.order_events ADD CONSTRAINT order_events_performed_by_fkey FOREIGN KEY (performed_by) REFERENCES profiles(id) ON DELETE SET NULL;
ALTER TABLE public.order_items ADD CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE RESTRICT;
ALTER TABLE public.order_items ADD CONSTRAINT order_items_variant_id_fkey FOREIGN KEY (variant_id) REFERENCES product_variants(id);
ALTER TABLE public.orders ADD CONSTRAINT orders_cart_id_fkey FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE SET NULL;
ALTER TABLE public.orders ADD CONSTRAINT orders_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE RESTRICT;
ALTER TABLE public.payment_transactions ADD CONSTRAINT payment_transactions_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE RESTRICT;
ALTER TABLE public.payment_transactions ADD CONSTRAINT payment_transactions_parent_transaction_id_fkey FOREIGN KEY (parent_transaction_id) REFERENCES payment_transactions(id);
ALTER TABLE public.product_images ADD CONSTRAINT product_images_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;
ALTER TABLE public.product_variants ADD CONSTRAINT product_variants_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT;
ALTER TABLE public.products ADD CONSTRAINT products_category_id_fkey FOREIGN KEY (category_id) REFERENCES categories(id);
ALTER TABLE public.profiles ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;

-- Indexes --------------------------------------------------------------------
CREATE INDEX cart_items_variant_idx ON public.cart_items USING btree (variant_id);
CREATE UNIQUE INDEX carts_one_active_per_user ON public.carts USING btree (user_id) WHERE (status = 'active'::text);
CREATE INDEX carts_user_idx ON public.carts USING btree (user_id);
CREATE INDEX categories_parent_idx ON public.categories USING btree (parent_id);
CREATE INDEX customer_addresses_user_idx ON public.customer_addresses USING btree (user_id);
CREATE UNIQUE INDEX customer_one_default_address ON public.customer_addresses USING btree (user_id) WHERE (is_default = true);
CREATE INDEX inventory_movements_variant_idx ON public.inventory_movements USING btree (variant_id, created_at);
CREATE INDEX order_events_order_idx ON public.order_events USING btree (order_id, created_at);
CREATE INDEX order_items_variant_idx ON public.order_items USING btree (variant_id);
CREATE INDEX orders_status_idx ON public.orders USING btree (status, created_at DESC);
CREATE INDEX orders_user_idx ON public.orders USING btree (user_id, created_at DESC);
CREATE INDEX payments_order_idx ON public.payment_transactions USING btree (order_id);
CREATE INDEX payments_parent_idx ON public.payment_transactions USING btree (parent_transaction_id);
CREATE INDEX product_images_product_idx ON public.product_images USING btree (product_id);
CREATE UNIQUE INDEX product_one_primary_image ON public.product_images USING btree (product_id) WHERE (is_primary = true);
CREATE INDEX variants_product_idx ON public.product_variants USING btree (product_id);
CREATE INDEX products_category_idx ON public.products USING btree (category_id);
CREATE INDEX products_status_idx ON public.products USING btree (status);

-- Functions ------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.espr_adjust_inventory(p_variant_id uuid, p_movement_type text, p_quantity_delta integer, p_idempotency_key text, p_reason text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_actor uuid;
    v_stock integer;
    v_new_stock bigint;
    v_movement_id uuid;
    v_existing public.inventory_movements%ROWTYPE;
BEGIN
    v_actor := auth.uid();

    -- Authentication and authorization
    IF v_actor IS NULL OR NOT EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE user_id = v_actor
        AND role IN ('owner', 'admin')
    ) THEN
        RAISE EXCEPTION 'Unauthorized inventory operation';
    END IF;

    -- Validate movement type
    IF p_movement_type IS NULL
       OR p_movement_type NOT IN (
           'restock', 'damage', 'adjustment'
       ) THEN
        RAISE EXCEPTION 'Invalid inventory movement type';
    END IF;

    -- Validate quantity
    IF p_quantity_delta IS NULL
       OR p_quantity_delta = 0 THEN
        RAISE EXCEPTION 'Quantity must be non-zero';
    END IF;

    IF p_movement_type = 'restock'
       AND p_quantity_delta < 0 THEN
        RAISE EXCEPTION 'Restock must increase stock';
    END IF;

    IF p_movement_type = 'damage'
       AND p_quantity_delta > 0 THEN
        RAISE EXCEPTION 'Damage must decrease stock';
    END IF;

    -- Require transaction identity and reason
    IF p_idempotency_key IS NULL
       OR length(trim(p_idempotency_key)) = 0
       OR length(p_idempotency_key) > 200 THEN
        RAISE EXCEPTION 'Invalid idempotency key';
    END IF;

    IF p_reason IS NULL
       OR length(trim(p_reason)) = 0
       OR length(p_reason) > 1000 THEN
        RAISE EXCEPTION 'Valid movement reason required';
    END IF;

    -- Serialize requests sharing the same transaction key
    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(
            p_idempotency_key, 0
        )
    );

    -- Prevent duplicate transactions
    SELECT *
    INTO v_existing
    FROM public.inventory_movements
    WHERE idempotency_key = p_idempotency_key;

    IF FOUND THEN
        IF v_existing.variant_id
               IS DISTINCT FROM p_variant_id
           OR v_existing.movement_type
               IS DISTINCT FROM p_movement_type
           OR v_existing.quantity_delta
               IS DISTINCT FROM p_quantity_delta
           OR v_existing.performed_by
               IS DISTINCT FROM v_actor
           OR v_existing.reason
               IS DISTINCT FROM p_reason THEN

            RAISE EXCEPTION
                'Conflicting inventory transaction';
        END IF;

        RETURN v_existing.id;
    END IF;

    -- Lock the variant during stock adjustment
    SELECT stock_quantity
    INTO v_stock
    FROM public.product_variants
    WHERE id = p_variant_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Product variant not found';
    END IF;

    v_new_stock :=
        v_stock::bigint + p_quantity_delta::bigint;

    IF v_new_stock < 0 THEN
        RAISE EXCEPTION 'Insufficient stock';
    END IF;

    IF v_new_stock > 2147483647 THEN
        RAISE EXCEPTION 'Stock quantity exceeds limit';
    END IF;

    -- Update the authoritative stock balance
    UPDATE public.product_variants
    SET
        stock_quantity = v_new_stock::integer,
        updated_at = now()
    WHERE id = p_variant_id;

    -- Record the corresponding movement
    INSERT INTO public.inventory_movements (
        variant_id,
        movement_type,
        quantity_delta,
        idempotency_key,
        reason,
        performed_by
    )
    VALUES (
        p_variant_id,
        p_movement_type,
        p_quantity_delta,
        p_idempotency_key,
        p_reason,
        v_actor
    )
    RETURNING id INTO v_movement_id;

    RETURN v_movement_id;
END;
$function$;

CREATE OR REPLACE FUNCTION private.espr_handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
    INSERT INTO public.profiles (
        id,
        full_name
    )
    VALUES (
        NEW.id,
        COALESCE(
            NEW.raw_user_meta_data ->> 'full_name',
            ''
        )
    )
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.user_roles (
        user_id,
        role
    )
    VALUES (
        NEW.id,
        'customer'
    )
    ON CONFLICT (user_id, role) DO NOTHING;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION private.espr_is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE user_id = (SELECT auth.uid())
        AND role IN ('owner', 'admin')
    );
$function$;

CREATE OR REPLACE FUNCTION public.rls_auto_enable()
 RETURNS event_trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE
  cmd record;
  tbl name;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        SELECT c.relname INTO tbl FROM pg_catalog.pg_class c WHERE c.oid = cmd.objid;
        EXECUTE format('alter table if exists %I.%I enable row level security', cmd.schema_name, tbl);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$function$;

-- Views (security_invoker; dependency order) ---------------------------------
CREATE VIEW public.v_daily_sales WITH (security_invoker=true) AS
 SELECT sales_date,
    paid_order_count,
    gross_collections_pesewas,
    refunds_pesewas,
    net_collections_pesewas
   FROM ( SELECT ((payment_transactions.confirmed_at AT TIME ZONE 'Africa/Accra'::text))::date AS sales_date,
            count(DISTINCT payment_transactions.order_id) FILTER (WHERE (payment_transactions.transaction_type = 'payment'::text)) AS paid_order_count,
            COALESCE(sum(payment_transactions.amount_pesewas) FILTER (WHERE (payment_transactions.transaction_type = 'payment'::text)), (0)::numeric) AS gross_collections_pesewas,
            COALESCE(sum(payment_transactions.amount_pesewas) FILTER (WHERE (payment_transactions.transaction_type = 'refund'::text)), (0)::numeric) AS refunds_pesewas,
            sum(
                CASE
                    WHEN (payment_transactions.transaction_type = 'refund'::text) THEN (- payment_transactions.amount_pesewas)
                    ELSE payment_transactions.amount_pesewas
                END) AS net_collections_pesewas
           FROM payment_transactions
          WHERE ((payment_transactions.status = 'succeeded'::text) AND (payment_transactions.confirmed_at IS NOT NULL))
          GROUP BY (((payment_transactions.confirmed_at AT TIME ZONE 'Africa/Accra'::text))::date)) result
  WHERE ( SELECT private.espr_is_admin() AS espr_is_admin);

CREATE VIEW public.v_ai_sales_metrics WITH (security_invoker=true) AS
 SELECT sales_date,
    paid_order_count,
    gross_collections_pesewas,
    refunds_pesewas,
    net_collections_pesewas,
    rolling_7_day_collections_pesewas
   FROM ( SELECT v_daily_sales.sales_date,
            v_daily_sales.paid_order_count,
            v_daily_sales.gross_collections_pesewas,
            v_daily_sales.refunds_pesewas,
            v_daily_sales.net_collections_pesewas,
            sum(v_daily_sales.net_collections_pesewas) OVER (ORDER BY ((v_daily_sales.sales_date)::timestamp without time zone) RANGE BETWEEN '6 days'::interval PRECEDING AND CURRENT ROW) AS rolling_7_day_collections_pesewas
           FROM v_daily_sales) result
  WHERE ( SELECT private.espr_is_admin() AS espr_is_admin);

CREATE VIEW public.v_low_stock WITH (security_invoker=true) AS
 SELECT product_id,
    product_name,
    variant_id,
    sku,
    stock_quantity,
    low_stock_threshold
   FROM ( SELECT p.id AS product_id,
            p.name AS product_name,
            v.id AS variant_id,
            v.sku,
            v.stock_quantity,
            v.low_stock_threshold
           FROM (product_variants v
             JOIN products p ON ((p.id = v.product_id)))
          WHERE ((v.stock_quantity <= v.low_stock_threshold) AND v.is_active AND (p.status = 'active'::text))) result
  WHERE ( SELECT private.espr_is_admin() AS espr_is_admin);

CREATE VIEW public.v_payment_summary WITH (security_invoker=true) AS
 SELECT order_id,
    transaction_count,
    paid_pesewas,
    refunded_pesewas,
    net_paid_pesewas
   FROM ( SELECT payment_transactions.order_id,
            count(*) AS transaction_count,
            COALESCE(sum(payment_transactions.amount_pesewas) FILTER (WHERE ((payment_transactions.status = 'succeeded'::text) AND (payment_transactions.transaction_type = 'payment'::text))), (0)::numeric) AS paid_pesewas,
            COALESCE(sum(payment_transactions.amount_pesewas) FILTER (WHERE ((payment_transactions.status = 'succeeded'::text) AND (payment_transactions.transaction_type = 'refund'::text))), (0)::numeric) AS refunded_pesewas,
            COALESCE(sum(
                CASE
                    WHEN (payment_transactions.transaction_type = 'refund'::text) THEN (- payment_transactions.amount_pesewas)
                    ELSE payment_transactions.amount_pesewas
                END) FILTER (WHERE (payment_transactions.status = 'succeeded'::text)), (0)::numeric) AS net_paid_pesewas
           FROM payment_transactions
          GROUP BY payment_transactions.order_id) result
  WHERE ( SELECT private.espr_is_admin() AS espr_is_admin);

CREATE VIEW public.v_business_overview WITH (security_invoker=true) AS
 SELECT active_products,
    total_orders,
    pending_orders,
    delivered_orders,
    purchasing_customers,
    low_stock_variants,
    net_collections_pesewas
   FROM ( SELECT ( SELECT count(*) AS count
                   FROM products
                  WHERE (products.status = 'active'::text)) AS active_products,
            ( SELECT count(*) AS count
                   FROM orders) AS total_orders,
            ( SELECT count(*) AS count
                   FROM orders
                  WHERE (orders.status = 'pending'::text)) AS pending_orders,
            ( SELECT count(*) AS count
                   FROM orders
                  WHERE (orders.status = 'delivered'::text)) AS delivered_orders,
            ( SELECT count(DISTINCT orders.user_id) AS count
                   FROM orders) AS purchasing_customers,
            ( SELECT count(*) AS count
                   FROM v_low_stock) AS low_stock_variants,
            ( SELECT COALESCE(sum(v_payment_summary.net_paid_pesewas), (0)::numeric) AS "coalesce"
                   FROM v_payment_summary) AS net_collections_pesewas) result
  WHERE ( SELECT private.espr_is_admin() AS espr_is_admin);

CREATE VIEW public.v_customer_history WITH (security_invoker=true) AS
 SELECT user_id,
    id AS order_id,
    order_number,
    status,
    total_pesewas,
    currency,
    created_at
   FROM orders o;

CREATE VIEW public.v_customer_insights WITH (security_invoker=true) AS
 SELECT user_id,
    delivered_orders,
    delivered_order_value_pesewas,
    average_order_value_pesewas,
    first_order_at,
    latest_order_at
   FROM ( SELECT o.user_id,
            count(*) AS delivered_orders,
            sum(o.total_pesewas) AS delivered_order_value_pesewas,
            avg(o.total_pesewas) AS average_order_value_pesewas,
            min(o.created_at) AS first_order_at,
            max(o.created_at) AS latest_order_at
           FROM orders o
          WHERE (o.status = 'delivered'::text)
          GROUP BY o.user_id) result
  WHERE ( SELECT private.espr_is_admin() AS espr_is_admin);

CREATE VIEW public.v_inventory_summary WITH (security_invoker=true) AS
 SELECT product_id,
    product_name,
    variant_count,
    total_stock,
    retail_stock_value_pesewas
   FROM ( SELECT p.id AS product_id,
            p.name AS product_name,
            count(v.id) AS variant_count,
            COALESCE(sum(v.stock_quantity), (0)::bigint) AS total_stock,
            COALESCE(sum((v.stock_quantity * v.price_pesewas)), (0)::numeric) AS retail_stock_value_pesewas
           FROM (products p
             LEFT JOIN product_variants v ON ((v.product_id = p.id)))
          GROUP BY p.id, p.name) result
  WHERE ( SELECT private.espr_is_admin() AS espr_is_admin);

CREATE VIEW public.v_monthly_sales WITH (security_invoker=true) AS
 SELECT sales_month,
    gross_collections_pesewas,
    refunds_pesewas,
    net_collections_pesewas
   FROM ( SELECT (date_trunc('month'::text, (v_daily_sales.sales_date)::timestamp without time zone))::date AS sales_month,
            sum(v_daily_sales.gross_collections_pesewas) AS gross_collections_pesewas,
            sum(v_daily_sales.refunds_pesewas) AS refunds_pesewas,
            sum(v_daily_sales.net_collections_pesewas) AS net_collections_pesewas
           FROM v_daily_sales
          GROUP BY ((date_trunc('month'::text, (v_daily_sales.sales_date)::timestamp without time zone))::date)) result
  WHERE ( SELECT private.espr_is_admin() AS espr_is_admin);

CREATE VIEW public.v_order_receipt WITH (security_invoker=true) AS
 SELECT o.id AS order_id,
    o.order_number,
    o.user_id,
    o.status,
    o.created_at,
    o.delivery_address,
    o.currency,
    o.subtotal_pesewas,
    o.delivery_fee_pesewas,
    o.discount_pesewas,
    o.tax_pesewas,
    o.total_pesewas,
    i.product_name,
    i.variant_name,
    i.sku,
    i.quantity,
    i.unit_price_pesewas,
    i.line_total_pesewas
   FROM (orders o
     JOIN order_items i ON ((i.order_id = o.id)));

CREATE VIEW public.v_order_tracking WITH (security_invoker=true) AS
 SELECT o.id AS order_id,
    o.user_id,
    o.order_number,
    o.status AS current_status,
    o.tracking_number,
    e.status AS event_status,
    e.description,
    e.created_at AS event_time
   FROM (orders o
     LEFT JOIN order_events e ON (((e.order_id = o.id) AND (e.customer_visible = true))));

CREATE VIEW public.v_product_catalog WITH (security_invoker=true) AS
 SELECT p.id AS product_id,
    p.name,
    p.slug,
    p.description,
    p.brand,
    c.name AS category_name,
    v.id AS variant_id,
    v.name AS variant_name,
    v.sku,
    v.attributes,
    v.price_pesewas,
    v.compare_at_price_pesewas,
    v.currency,
    (v.stock_quantity > 0) AS in_stock,
    i.storage_path AS primary_image
   FROM (((products p
     JOIN categories c ON ((c.id = p.category_id)))
     JOIN product_variants v ON ((v.product_id = p.id)))
     LEFT JOIN product_images i ON (((i.product_id = p.id) AND i.is_primary)))
  WHERE ((p.status = 'active'::text) AND c.is_active AND v.is_active);

CREATE VIEW public.v_product_availability WITH (security_invoker=true) AS
 SELECT product_id,
    variant_id,
    sku,
    in_stock
   FROM v_product_catalog;

CREATE VIEW public.v_top_selling_products WITH (security_invoker=true) AS
 SELECT product_id,
    product_name,
    units_sold,
    delivered_merchandise_value_pesewas
   FROM ( SELECT v.product_id,
            p.name AS product_name,
            sum(i.quantity) AS units_sold,
            sum(i.line_total_pesewas) AS delivered_merchandise_value_pesewas
           FROM (((order_items i
             JOIN orders o ON ((o.id = i.order_id)))
             JOIN product_variants v ON ((v.id = i.variant_id)))
             JOIN products p ON ((p.id = v.product_id)))
          WHERE (o.status = 'delivered'::text)
          GROUP BY v.product_id, p.name) result
  WHERE ( SELECT private.espr_is_admin() AS espr_is_admin);

CREATE VIEW public.v_sales_by_category WITH (security_invoker=true) AS
 SELECT category_id,
    category_name,
    units_sold,
    delivered_merchandise_value_pesewas
   FROM ( SELECT c.id AS category_id,
            c.name AS category_name,
            sum(t.units_sold) AS units_sold,
            sum(t.delivered_merchandise_value_pesewas) AS delivered_merchandise_value_pesewas
           FROM ((v_top_selling_products t
             JOIN products p ON ((p.id = t.product_id)))
             JOIN categories c ON ((c.id = p.category_id)))
          GROUP BY c.id, c.name) result
  WHERE ( SELECT private.espr_is_admin() AS espr_is_admin);

-- Triggers -------------------------------------------------------------------
CREATE TRIGGER espr_on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION private.espr_handle_new_user();
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_event_trigger WHERE evtname = 'ensure_rls') THEN
        CREATE EVENT TRIGGER ensure_rls ON ddl_command_end
            WHEN TAG IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
            EXECUTE FUNCTION public.rls_auto_enable();
    END IF;
END
$$;

-- Row level security ----------------------------------------------------------
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY cart_items_delete_own ON public.cart_items AS PERMISSIVE FOR DELETE TO authenticated
    USING ((EXISTS ( SELECT 1
   FROM carts c
  WHERE ((c.id = cart_items.cart_id) AND (c.user_id = ( SELECT auth.uid() AS uid)) AND (c.status = 'active'::text)))));
CREATE POLICY cart_items_insert_own ON public.cart_items AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((EXISTS ( SELECT 1
   FROM carts c
  WHERE ((c.id = cart_items.cart_id) AND (c.user_id = ( SELECT auth.uid() AS uid)) AND (c.status = 'active'::text)))) AND (EXISTS ( SELECT 1
   FROM v_product_catalog v
  WHERE ((v.variant_id = cart_items.variant_id) AND (v.in_stock = true))))));
CREATE POLICY cart_items_read_own ON public.cart_items AS PERMISSIVE FOR SELECT TO authenticated
    USING ((EXISTS ( SELECT 1
   FROM carts c
  WHERE ((c.id = cart_items.cart_id) AND (c.user_id = ( SELECT auth.uid() AS uid))))));
CREATE POLICY cart_items_update_own ON public.cart_items AS PERMISSIVE FOR UPDATE TO authenticated
    USING ((EXISTS ( SELECT 1
   FROM carts c
  WHERE ((c.id = cart_items.cart_id) AND (c.user_id = ( SELECT auth.uid() AS uid)) AND (c.status = 'active'::text)))))
    WITH CHECK (((EXISTS ( SELECT 1
   FROM carts c
  WHERE ((c.id = cart_items.cart_id) AND (c.user_id = ( SELECT auth.uid() AS uid)) AND (c.status = 'active'::text)))) AND (EXISTS ( SELECT 1
   FROM v_product_catalog v
  WHERE ((v.variant_id = cart_items.variant_id) AND (v.in_stock = true))))));
CREATE POLICY carts_create_own ON public.carts AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND (status = 'active'::text)));
CREATE POLICY carts_read_own ON public.carts AS PERMISSIVE FOR SELECT TO authenticated
    USING ((user_id = ( SELECT auth.uid() AS uid)));
CREATE POLICY categories_public_read ON public.categories AS PERMISSIVE FOR SELECT TO anon, authenticated
    USING ((is_active = true));
CREATE POLICY espr_admin_insert ON public.categories AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY espr_admin_read ON public.categories AS PERMISSIVE FOR SELECT TO authenticated
    USING (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY espr_admin_update ON public.categories AS PERMISSIVE FOR UPDATE TO authenticated
    USING (( SELECT private.espr_is_admin() AS espr_is_admin))
    WITH CHECK (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY addresses_manage_own ON public.customer_addresses AS PERMISSIVE FOR ALL TO authenticated
    USING ((( SELECT auth.uid() AS uid) = user_id))
    WITH CHECK ((( SELECT auth.uid() AS uid) = user_id));
CREATE POLICY espr_admin_read ON public.inventory_movements AS PERMISSIVE FOR SELECT TO authenticated
    USING (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY espr_admin_read ON public.order_events AS PERMISSIVE FOR SELECT TO authenticated
    USING (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY order_events_read_own ON public.order_events AS PERMISSIVE FOR SELECT TO authenticated
    USING (((customer_visible = true) AND (EXISTS ( SELECT 1
   FROM orders o
  WHERE ((o.id = order_events.order_id) AND (o.user_id = ( SELECT auth.uid() AS uid)))))));
CREATE POLICY espr_admin_read ON public.order_items AS PERMISSIVE FOR SELECT TO authenticated
    USING (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY order_items_read_own ON public.order_items AS PERMISSIVE FOR SELECT TO authenticated
    USING ((EXISTS ( SELECT 1
   FROM orders o
  WHERE ((o.id = order_items.order_id) AND (o.user_id = ( SELECT auth.uid() AS uid))))));
CREATE POLICY espr_admin_read ON public.orders AS PERMISSIVE FOR SELECT TO authenticated
    USING (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY orders_read_own ON public.orders AS PERMISSIVE FOR SELECT TO authenticated
    USING ((user_id = ( SELECT auth.uid() AS uid)));
CREATE POLICY espr_admin_read ON public.payment_transactions AS PERMISSIVE FOR SELECT TO authenticated
    USING (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY espr_admin_delete_images ON public.product_images AS PERMISSIVE FOR DELETE TO authenticated
    USING (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY espr_admin_insert ON public.product_images AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY espr_admin_read ON public.product_images AS PERMISSIVE FOR SELECT TO authenticated
    USING (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY espr_admin_update ON public.product_images AS PERMISSIVE FOR UPDATE TO authenticated
    USING (( SELECT private.espr_is_admin() AS espr_is_admin))
    WITH CHECK (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY product_images_public_read ON public.product_images AS PERMISSIVE FOR SELECT TO anon, authenticated
    USING ((EXISTS ( SELECT 1
   FROM products p
  WHERE ((p.id = product_images.product_id) AND (p.status = 'active'::text)))));
CREATE POLICY espr_admin_insert ON public.product_variants AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY espr_admin_read ON public.product_variants AS PERMISSIVE FOR SELECT TO authenticated
    USING (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY espr_admin_update ON public.product_variants AS PERMISSIVE FOR UPDATE TO authenticated
    USING (( SELECT private.espr_is_admin() AS espr_is_admin))
    WITH CHECK (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY variants_public_read ON public.product_variants AS PERMISSIVE FOR SELECT TO anon, authenticated
    USING (((is_active = true) AND (EXISTS ( SELECT 1
   FROM products p
  WHERE ((p.id = product_variants.product_id) AND (p.status = 'active'::text))))));
CREATE POLICY espr_admin_insert ON public.products AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY espr_admin_read ON public.products AS PERMISSIVE FOR SELECT TO authenticated
    USING (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY espr_admin_update ON public.products AS PERMISSIVE FOR UPDATE TO authenticated
    USING (( SELECT private.espr_is_admin() AS espr_is_admin))
    WITH CHECK (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY products_public_read ON public.products AS PERMISSIVE FOR SELECT TO anon, authenticated
    USING (((status = 'active'::text) AND (EXISTS ( SELECT 1
   FROM categories c
  WHERE ((c.id = products.category_id) AND (c.is_active = true))))));
CREATE POLICY espr_admin_read ON public.profiles AS PERMISSIVE FOR SELECT TO authenticated
    USING (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY profiles_insert_own ON public.profiles AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK ((( SELECT auth.uid() AS uid) = id));
CREATE POLICY profiles_read_own ON public.profiles AS PERMISSIVE FOR SELECT TO authenticated
    USING ((( SELECT auth.uid() AS uid) = id));
CREATE POLICY profiles_update_own ON public.profiles AS PERMISSIVE FOR UPDATE TO authenticated
    USING ((( SELECT auth.uid() AS uid) = id))
    WITH CHECK ((( SELECT auth.uid() AS uid) = id));
CREATE POLICY espr_admin_read ON public.store_settings AS PERMISSIVE FOR SELECT TO authenticated
    USING (( SELECT private.espr_is_admin() AS espr_is_admin));
CREATE POLICY store_settings_public_read ON public.store_settings AS PERMISSIVE FOR SELECT TO anon, authenticated
    USING ((is_public = true));
CREATE POLICY roles_read_own ON public.user_roles AS PERMISSIVE FOR SELECT TO authenticated
    USING ((( SELECT auth.uid() AS uid) = user_id));

-- Privileges (exact live ACLs; Supabase default privileges are revoked first) --
REVOKE ALL ON TABLE public.cart_items FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.cart_items TO service_role;
GRANT SELECT, DELETE ON TABLE public.cart_items TO authenticated;
REVOKE ALL ON TABLE public.carts FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.carts TO service_role;
GRANT SELECT ON TABLE public.carts TO authenticated;
REVOKE ALL ON TABLE public.categories FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.categories TO service_role;
GRANT SELECT ON TABLE public.categories TO anon;
GRANT SELECT ON TABLE public.categories TO authenticated;
REVOKE ALL ON TABLE public.customer_addresses FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.customer_addresses TO service_role;
GRANT SELECT, DELETE ON TABLE public.customer_addresses TO authenticated;
REVOKE ALL ON TABLE public.inventory_movements FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.inventory_movements TO service_role;
GRANT SELECT ON TABLE public.inventory_movements TO authenticated;
REVOKE ALL ON TABLE public.order_events FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.order_events TO service_role;
GRANT SELECT ON TABLE public.order_events TO authenticated;
REVOKE ALL ON TABLE public.order_items FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.order_items TO service_role;
GRANT SELECT ON TABLE public.order_items TO authenticated;
REVOKE ALL ON TABLE public.orders FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.orders TO service_role;
GRANT SELECT ON TABLE public.orders TO authenticated;
REVOKE ALL ON TABLE public.payment_transactions FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.payment_transactions TO service_role;
GRANT SELECT ON TABLE public.payment_transactions TO authenticated;
REVOKE ALL ON TABLE public.product_images FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.product_images TO service_role;
GRANT SELECT ON TABLE public.product_images TO anon;
GRANT SELECT, DELETE ON TABLE public.product_images TO authenticated;
REVOKE ALL ON TABLE public.product_variants FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.product_variants TO service_role;
GRANT SELECT ON TABLE public.product_variants TO anon;
GRANT SELECT ON TABLE public.product_variants TO authenticated;
REVOKE ALL ON TABLE public.products FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.products TO service_role;
GRANT SELECT ON TABLE public.products TO anon;
GRANT SELECT ON TABLE public.products TO authenticated;
REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.profiles TO service_role;
GRANT SELECT ON TABLE public.profiles TO authenticated;
REVOKE ALL ON TABLE public.store_settings FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.store_settings TO service_role;
GRANT SELECT ON TABLE public.store_settings TO anon;
GRANT SELECT ON TABLE public.store_settings TO authenticated;
REVOKE ALL ON TABLE public.user_roles FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.user_roles TO service_role;
GRANT SELECT ON TABLE public.user_roles TO authenticated;
GRANT INSERT (cart_id) ON public.cart_items TO authenticated;
GRANT INSERT (variant_id) ON public.cart_items TO authenticated;
GRANT INSERT (quantity), UPDATE (quantity) ON public.cart_items TO authenticated;
GRANT INSERT (user_id) ON public.carts TO authenticated;
GRANT INSERT (parent_id), UPDATE (parent_id) ON public.categories TO authenticated;
GRANT INSERT (name), UPDATE (name) ON public.categories TO authenticated;
GRANT INSERT (slug), UPDATE (slug) ON public.categories TO authenticated;
GRANT INSERT (description), UPDATE (description) ON public.categories TO authenticated;
GRANT INSERT (image_path), UPDATE (image_path) ON public.categories TO authenticated;
GRANT INSERT (is_active), UPDATE (is_active) ON public.categories TO authenticated;
GRANT INSERT (sort_order), UPDATE (sort_order) ON public.categories TO authenticated;
GRANT INSERT (user_id) ON public.customer_addresses TO authenticated;
GRANT INSERT (recipient_name), UPDATE (recipient_name) ON public.customer_addresses TO authenticated;
GRANT INSERT (phone), UPDATE (phone) ON public.customer_addresses TO authenticated;
GRANT INSERT (region), UPDATE (region) ON public.customer_addresses TO authenticated;
GRANT INSERT (city), UPDATE (city) ON public.customer_addresses TO authenticated;
GRANT INSERT (address_line), UPDATE (address_line) ON public.customer_addresses TO authenticated;
GRANT INSERT (digital_address), UPDATE (digital_address) ON public.customer_addresses TO authenticated;
GRANT INSERT (is_default), UPDATE (is_default) ON public.customer_addresses TO authenticated;
GRANT INSERT (product_id) ON public.product_images TO authenticated;
GRANT INSERT (storage_path), UPDATE (storage_path) ON public.product_images TO authenticated;
GRANT INSERT (alt_text), UPDATE (alt_text) ON public.product_images TO authenticated;
GRANT INSERT (sort_order), UPDATE (sort_order) ON public.product_images TO authenticated;
GRANT INSERT (is_primary), UPDATE (is_primary) ON public.product_images TO authenticated;
GRANT INSERT (product_id) ON public.product_variants TO authenticated;
GRANT INSERT (sku), UPDATE (sku) ON public.product_variants TO authenticated;
GRANT INSERT (barcode), UPDATE (barcode) ON public.product_variants TO authenticated;
GRANT INSERT (name), UPDATE (name) ON public.product_variants TO authenticated;
GRANT INSERT (attributes), UPDATE (attributes) ON public.product_variants TO authenticated;
GRANT INSERT (price_pesewas), UPDATE (price_pesewas) ON public.product_variants TO authenticated;
GRANT INSERT (compare_at_price_pesewas), UPDATE (compare_at_price_pesewas) ON public.product_variants TO authenticated;
GRANT INSERT (low_stock_threshold), UPDATE (low_stock_threshold) ON public.product_variants TO authenticated;
GRANT INSERT (is_active), UPDATE (is_active) ON public.product_variants TO authenticated;
GRANT INSERT (category_id), UPDATE (category_id) ON public.products TO authenticated;
GRANT INSERT (name), UPDATE (name) ON public.products TO authenticated;
GRANT INSERT (slug), UPDATE (slug) ON public.products TO authenticated;
GRANT INSERT (description), UPDATE (description) ON public.products TO authenticated;
GRANT INSERT (brand), UPDATE (brand) ON public.products TO authenticated;
GRANT INSERT (status), UPDATE (status) ON public.products TO authenticated;
GRANT INSERT (id) ON public.profiles TO authenticated;
GRANT INSERT (full_name), UPDATE (full_name) ON public.profiles TO authenticated;
GRANT INSERT (phone), UPDATE (phone) ON public.profiles TO authenticated;
REVOKE ALL ON TABLE public.v_ai_sales_metrics FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.v_ai_sales_metrics TO service_role;
GRANT SELECT ON TABLE public.v_ai_sales_metrics TO authenticated;
REVOKE ALL ON TABLE public.v_business_overview FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.v_business_overview TO service_role;
GRANT SELECT ON TABLE public.v_business_overview TO authenticated;
REVOKE ALL ON TABLE public.v_customer_history FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.v_customer_history TO service_role;
GRANT SELECT ON TABLE public.v_customer_history TO authenticated;
REVOKE ALL ON TABLE public.v_customer_insights FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.v_customer_insights TO service_role;
GRANT SELECT ON TABLE public.v_customer_insights TO authenticated;
REVOKE ALL ON TABLE public.v_daily_sales FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.v_daily_sales TO service_role;
GRANT SELECT ON TABLE public.v_daily_sales TO authenticated;
REVOKE ALL ON TABLE public.v_inventory_summary FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.v_inventory_summary TO service_role;
GRANT SELECT ON TABLE public.v_inventory_summary TO authenticated;
REVOKE ALL ON TABLE public.v_low_stock FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.v_low_stock TO service_role;
GRANT SELECT ON TABLE public.v_low_stock TO authenticated;
REVOKE ALL ON TABLE public.v_monthly_sales FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.v_monthly_sales TO service_role;
GRANT SELECT ON TABLE public.v_monthly_sales TO authenticated;
REVOKE ALL ON TABLE public.v_order_receipt FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.v_order_receipt TO service_role;
GRANT SELECT ON TABLE public.v_order_receipt TO authenticated;
REVOKE ALL ON TABLE public.v_order_tracking FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.v_order_tracking TO service_role;
GRANT SELECT ON TABLE public.v_order_tracking TO authenticated;
REVOKE ALL ON TABLE public.v_payment_summary FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.v_payment_summary TO service_role;
GRANT SELECT ON TABLE public.v_payment_summary TO authenticated;
REVOKE ALL ON TABLE public.v_product_availability FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.v_product_availability TO service_role;
GRANT SELECT ON TABLE public.v_product_availability TO anon;
GRANT SELECT ON TABLE public.v_product_availability TO authenticated;
REVOKE ALL ON TABLE public.v_product_catalog FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.v_product_catalog TO service_role;
GRANT SELECT ON TABLE public.v_product_catalog TO anon;
GRANT SELECT ON TABLE public.v_product_catalog TO authenticated;
REVOKE ALL ON TABLE public.v_sales_by_category FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.v_sales_by_category TO service_role;
GRANT SELECT ON TABLE public.v_sales_by_category TO authenticated;
REVOKE ALL ON TABLE public.v_top_selling_products FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.v_top_selling_products TO service_role;
GRANT SELECT ON TABLE public.v_top_selling_products TO authenticated;
REVOKE ALL ON SEQUENCE public.orders_order_number_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, UPDATE, USAGE ON SEQUENCE public.orders_order_number_seq TO anon;
GRANT SELECT, UPDATE, USAGE ON SEQUENCE public.orders_order_number_seq TO authenticated;
GRANT SELECT, UPDATE, USAGE ON SEQUENCE public.orders_order_number_seq TO service_role;
REVOKE ALL ON FUNCTION private.espr_adjust_inventory(p_variant_id uuid, p_movement_type text, p_quantity_delta integer, p_idempotency_key text, p_reason text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_handle_new_user() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_is_admin() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.espr_is_admin() TO authenticated;
REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rls_auto_enable() TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.rls_auto_enable() TO anon;
GRANT EXECUTE ON FUNCTION public.rls_auto_enable() TO authenticated;
GRANT EXECUTE ON FUNCTION public.rls_auto_enable() TO service_role;

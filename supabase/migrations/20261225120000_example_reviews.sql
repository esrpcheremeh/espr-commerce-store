-- APPROVED by owner 2026-12-25 ("Yes, add the notice and example reviews"; "add the example reviews").
-- Example reviews for the pre-launch preview store, removed at launch.
--
--  * product_reviews.is_example: an example review has no reviewer account (user_id is NULL), is
--    never a verified purchase, and can only be written by the database owner or service tooling
--    (the guard trigger forces is_example = false for every API insert).
--  * Product pages label each example review "Example review"; the site-wide preview notice says
--    reviews are examples; admin Reviews lists customer reviews only.
--  * remove_starter_data (Admin > Products > "Remove starter products") now also deletes every
--    example review, so launch clears them in the same step as the starter products.
--  * Ratings on cards (v_product_ratings) count example reviews while they exist.

ALTER TABLE public.product_reviews ADD COLUMN is_example boolean NOT NULL DEFAULT false;
ALTER TABLE public.product_reviews ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.product_reviews ADD CONSTRAINT product_reviews_example_shape CHECK (
    (is_example AND user_id IS NULL AND NOT verified_purchase) OR (NOT is_example AND user_id IS NOT NULL)
);
-- Visitors read the flag to label example reviews; customers can never write it (no INSERT/UPDATE grant).
GRANT SELECT (is_example) ON public.product_reviews TO anon;
COMMENT ON COLUMN public.product_reviews.is_example IS 'Pre-launch example review (no reviewer account, never verified). Removed by remove_starter_data.';

CREATE OR REPLACE FUNCTION private.espr_product_review_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
DECLARE
    v_user uuid := auth.uid();
    v_admin boolean := (SELECT private.espr_is_admin());
BEGIN
    IF TG_OP = 'INSERT' THEN
        -- Example reviews (pre-launch preview only): written by the database owner or service
        -- tooling, never through the API. They have no reviewer account and are never verified.
        IF NEW.is_example AND v_user IS NULL AND current_user NOT IN ('anon', 'authenticated') THEN
            NEW.user_id := NULL;
            NEW.verified_purchase := false;
            NEW.is_hidden := coalesce(NEW.is_hidden, false);
            NEW.created_at := coalesce(NEW.created_at, now());
            NEW.updated_at := NEW.created_at;
            NEW.title := btrim(NEW.title);
            NEW.body := btrim(NEW.body);
            NEW.author_name := btrim(NEW.author_name);
            RETURN NEW;
        END IF;
        NEW.is_example := false;
        NEW.user_id := v_user;
        NEW.is_hidden := false;
        NEW.created_at := now();
    ELSE
        NEW.is_example := OLD.is_example;
        NEW.id := OLD.id;
        NEW.user_id := OLD.user_id;
        NEW.product_id := OLD.product_id;
        NEW.created_at := OLD.created_at;
        IF OLD.user_id IS DISTINCT FROM v_user THEN
            -- Admins moderating someone else's review: only visibility may change.
            NEW.rating := OLD.rating;
            NEW.title := OLD.title;
            NEW.body := OLD.body;
            NEW.author_name := OLD.author_name;
            NEW.verified_purchase := OLD.verified_purchase;
            NEW.updated_at := OLD.updated_at;
            RETURN NEW;
        END IF;
        IF NOT v_admin THEN NEW.is_hidden := OLD.is_hidden; END IF;
    END IF;
    NEW.title := btrim(NEW.title);
    NEW.body := btrim(NEW.body);
    NEW.author_name := btrim(NEW.author_name);
    NEW.updated_at := now();
    NEW.verified_purchase := EXISTS (
        SELECT 1
        FROM public.orders o
        JOIN public.order_items oi ON oi.order_id = o.id
        JOIN public.product_variants v ON v.id = oi.variant_id
        WHERE o.user_id = NEW.user_id
          AND o.status = 'delivered'
          AND NOT o.is_simulated
          AND v.product_id = NEW.product_id
    );
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION private.espr_remove_starter_data()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_sim uuid[];
    v_keep uuid[];
    v_drop uuid[];
    v_orders integer;
    v_deleted integer;
    v_archived integer;
    v_examples integer;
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
    -- Example reviews were only for the pre-launch preview.
    DELETE FROM public.product_reviews WHERE is_example;
    GET DIAGNOSTICS v_examples = ROW_COUNT;
    -- Starter category photos go with the starter products; categories stay for real products.
    UPDATE public.categories SET image_path = NULL WHERE image_path LIKE '/preview/products/%';

    RETURN jsonb_build_object('orders_removed', v_orders, 'products_removed', v_deleted, 'products_archived', v_archived, 'example_reviews_removed', v_examples);
END;
$function$;

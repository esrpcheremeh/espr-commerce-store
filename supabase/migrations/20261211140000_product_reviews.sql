-- APPROVED by owner 2026-12-11 ("Yes, add and apply"; "Signed-in, publish at once").
-- Customer product reviews, shown on product pages and as the star rating on product cards.
--
--  * public.product_reviews: one review per signed-in customer per product (1-5 stars, short title,
--    text, display name). Published at once. Guest checkout sessions (anonymous sign-in) cannot
--    review. "Verified purchase" is set by the database, never by the client: the reviewer has a
--    delivered, real (not simulated) order containing this product.
--  * Admins (owner/admin) can hide or show any review; they cannot change a customer's words.
--  * public.v_product_ratings: visible reviews per product (count, average), read by the catalogue.
--  * No new SECURITY DEFINER code: the guard trigger runs as the caller, so the purchase check sees
--    only the caller's own orders through the existing RLS policies.

CREATE TABLE public.product_reviews (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 120),
    body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 10 AND 2000),
    author_name text NOT NULL CHECK (char_length(btrim(author_name)) BETWEEN 1 AND 40),
    verified_purchase boolean NOT NULL DEFAULT false,
    is_hidden boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT product_reviews_one_per_customer UNIQUE (product_id, user_id)
);
CREATE INDEX product_reviews_user_id_idx ON public.product_reviews (user_id);
COMMENT ON TABLE public.product_reviews IS 'Customer reviews: one per signed-in customer per product. verified_purchase and is_hidden are controlled by the database and admins.';

-- Keeps server-controlled fields out of the client's hands on every insert and update.
CREATE FUNCTION private.espr_product_review_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_admin boolean := (SELECT private.espr_is_admin());
BEGIN
    IF TG_OP = 'INSERT' THEN
        NEW.user_id := v_user;
        NEW.is_hidden := false;
        NEW.created_at := now();
    ELSE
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
$$;
REVOKE ALL ON FUNCTION private.espr_product_review_guard() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.espr_product_review_guard() TO authenticated;

CREATE TRIGGER espr_product_review_guard
    BEFORE INSERT OR UPDATE ON public.product_reviews
    FOR EACH ROW EXECUTE FUNCTION private.espr_product_review_guard();

ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.product_reviews FROM PUBLIC, anon, authenticated;
-- Visitors never see who wrote a review (user_id); signed-in customers need it to find their own.
GRANT SELECT (id, product_id, rating, title, body, author_name, verified_purchase, is_hidden, created_at, updated_at) ON public.product_reviews TO anon;
GRANT SELECT ON public.product_reviews TO authenticated;
GRANT INSERT (product_id, rating, title, body, author_name) ON public.product_reviews TO authenticated;
GRANT UPDATE (rating, title, body, author_name, is_hidden) ON public.product_reviews TO authenticated;
GRANT DELETE ON public.product_reviews TO authenticated;

CREATE POLICY product_reviews_public_read ON public.product_reviews AS PERMISSIVE FOR SELECT TO anon, authenticated
    USING (NOT is_hidden);
CREATE POLICY product_reviews_read_own ON public.product_reviews AS PERMISSIVE FOR SELECT TO authenticated
    USING (user_id = (SELECT auth.uid()));
CREATE POLICY espr_admin_read ON public.product_reviews AS PERMISSIVE FOR SELECT TO authenticated
    USING ((SELECT private.espr_is_admin()));
CREATE POLICY product_reviews_insert_own ON public.product_reviews AS PERMISSIVE FOR INSERT TO authenticated
    WITH CHECK (
        user_id = (SELECT auth.uid())
        AND coalesce(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
        AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.status = 'active')
    );
CREATE POLICY product_reviews_update_own ON public.product_reviews AS PERMISSIVE FOR UPDATE TO authenticated
    USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY espr_admin_update ON public.product_reviews AS PERMISSIVE FOR UPDATE TO authenticated
    USING ((SELECT private.espr_is_admin())) WITH CHECK ((SELECT private.espr_is_admin()));
CREATE POLICY product_reviews_delete_own ON public.product_reviews AS PERMISSIVE FOR DELETE TO authenticated
    USING (user_id = (SELECT auth.uid()));
CREATE POLICY espr_admin_delete ON public.product_reviews AS PERMISSIVE FOR DELETE TO authenticated
    USING ((SELECT private.espr_is_admin()));

-- Rating shown on product cards: visible reviews only, read with the caller's own rights.
CREATE VIEW public.v_product_ratings WITH (security_invoker = true) AS
    SELECT product_id, count(*)::integer AS review_count, round(avg(rating)::numeric, 1) AS average_rating
    FROM public.product_reviews
    WHERE NOT is_hidden
    GROUP BY product_id;
REVOKE ALL ON public.v_product_ratings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.v_product_ratings TO anon, authenticated;

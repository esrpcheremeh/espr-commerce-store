-- APPROVED by owner 2026-12-11: "Yes, add and apply" (two columns) and "Store Gmail for now"
-- (sender). Post-delivery review request emails.
--
--  * public.orders.review_requested_at: set when the review request for a delivered order is sent
--    (or skipped because everything in it was already reviewed), so each order gets at most one.
--  * public.profiles.review_emails_opt_out_at: the customer unsubscribed from review requests.
--  * Four routines for the daily email job, executable only by service_role (the server-only key
--    the job uses); no customer, visitor or admin session can call them:
--      espr_review_requests_due  orders delivered between p_min_age and p_max_age ago, real (not
--                                simulated) orders of signed-in customers with a confirmed email,
--                                not yet requested, not opted out; with the products still on sale
--                                that the customer has not reviewed yet.
--      espr_claim_review_request marks one order as requested (true once; false if already done).
--      espr_release_review_request clears the mark again when sending failed, so it retries.
--      espr_opt_out_review_emails records an unsubscribe (from the signed link in the email).
--  * Customers and admins cannot write either column (no column grants are added).

ALTER TABLE public.orders ADD COLUMN review_requested_at timestamptz;
COMMENT ON COLUMN public.orders.review_requested_at IS 'When the post-delivery review request was sent (or skipped). Set only by the email job.';

ALTER TABLE public.profiles ADD COLUMN review_emails_opt_out_at timestamptz;
COMMENT ON COLUMN public.profiles.review_emails_opt_out_at IS 'Customer unsubscribed from review request emails. Set only through the unsubscribe link.';

CREATE INDEX orders_review_request_due_idx ON public.orders (updated_at)
    WHERE status = 'delivered' AND review_requested_at IS NULL AND NOT is_simulated;

CREATE FUNCTION public.espr_review_requests_due(p_min_age interval, p_max_age interval, p_limit integer)
RETURNS TABLE (order_id uuid, order_number text, user_id uuid, email text, full_name text, delivered_at timestamptz, items jsonb)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    WITH delivered AS (
        SELECT o.id, o.order_number, o.user_id,
               coalesce((SELECT max(e.created_at) FROM public.order_events e WHERE e.order_id = o.id AND e.status = 'delivered'), o.updated_at) AS delivered_at
        FROM public.orders o
        WHERE o.status = 'delivered' AND NOT o.is_simulated AND o.review_requested_at IS NULL AND o.user_id IS NOT NULL
    )
    SELECT d.id, d.order_number, d.user_id, u.email::text, p.full_name, d.delivered_at,
           coalesce((
               SELECT jsonb_agg(jsonb_build_object('name', x.name, 'slug', x.slug) ORDER BY x.name)
               FROM (
                   SELECT DISTINCT pr.name, pr.slug
                   FROM public.order_items oi
                   JOIN public.product_variants v ON v.id = oi.variant_id
                   JOIN public.products pr ON pr.id = v.product_id
                   WHERE oi.order_id = d.id AND pr.status = 'active'
                     AND NOT EXISTS (SELECT 1 FROM public.product_reviews r WHERE r.product_id = pr.id AND r.user_id = d.user_id)
               ) x
           ), '[]'::jsonb)
    FROM delivered d
    JOIN auth.users u ON u.id = d.user_id
    LEFT JOIN public.profiles p ON p.id = d.user_id
    WHERE d.delivered_at <= now() - p_min_age
      AND d.delivered_at > now() - p_max_age
      AND u.email IS NOT NULL AND u.email_confirmed_at IS NOT NULL
      AND NOT coalesce(u.is_anonymous, false)
      AND p.review_emails_opt_out_at IS NULL
    ORDER BY d.delivered_at
    LIMIT least(greatest(coalesce(p_limit, 20), 1), 100);
$$;

CREATE FUNCTION public.espr_claim_review_request(p_order_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
    WITH claimed AS (
        UPDATE public.orders SET review_requested_at = now()
        WHERE id = p_order_id AND status = 'delivered' AND NOT is_simulated AND review_requested_at IS NULL
        RETURNING 1
    )
    SELECT EXISTS (SELECT 1 FROM claimed);
$$;

CREATE FUNCTION public.espr_release_review_request(p_order_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
    UPDATE public.orders SET review_requested_at = NULL WHERE id = p_order_id;
$$;

CREATE FUNCTION public.espr_opt_out_review_emails(p_user_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
    UPDATE public.profiles SET review_emails_opt_out_at = coalesce(review_emails_opt_out_at, now()) WHERE id = p_user_id;
$$;

REVOKE ALL ON FUNCTION public.espr_review_requests_due(interval, interval, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.espr_claim_review_request(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.espr_release_review_request(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.espr_opt_out_review_emails(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.espr_review_requests_due(interval, interval, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.espr_claim_review_request(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.espr_release_review_request(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.espr_opt_out_review_emails(uuid) TO service_role;

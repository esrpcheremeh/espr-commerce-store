-- APPROVED by owner 2026-12-07 ("approve reminders table + free version").
-- WhatsApp deals and checkout reminders, sent by hand from the store's own phone (no paid service).
--
--  * public.marketing_contacts: one row per phone number that agreed to receive offers or a
--    reminder. Stores the consent date, where it was given, an unsubscribe date and, for checkout
--    opt-ins, a short list of what was in the cart (names and quantities only; never prices,
--    which come from the catalogue).
--  * Writes go only through public.save_marketing_consent (SECURITY INVOKER wrapper over a private
--    SECURITY DEFINER routine with explicit checks), callable by signed-in users including guest
--    sessions. Admins (owner/admin) can read the list and update only last_contacted_at,
--    unsubscribed_at and updated_at. No customer can read the list. RLS default-deny.
--  * "Did not finish" is derived, not stored: a checkout opt-in with no order from the same user
--    since the checkout started.

CREATE TABLE public.marketing_contacts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
    phone text NOT NULL UNIQUE CHECK (phone ~ '^\+[1-9][0-9]{7,14}$'),
    name text CHECK (name IS NULL OR char_length(name) BETWEEN 1 AND 80),
    source text NOT NULL CHECK (source IN ('deals', 'checkout')),
    consented_at timestamptz NOT NULL DEFAULT now(),
    unsubscribed_at timestamptz,
    checkout_started_at timestamptz,
    cart_summary jsonb CHECK (cart_summary IS NULL OR (jsonb_typeof(cart_summary) = 'array' AND jsonb_array_length(cart_summary) <= 20)),
    last_contacted_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX marketing_contacts_user_id_idx ON public.marketing_contacts (user_id);
COMMENT ON TABLE public.marketing_contacts IS 'People who agreed to WhatsApp offers or a checkout reminder. Written only via save_marketing_consent.';

ALTER TABLE public.marketing_contacts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.marketing_contacts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.marketing_contacts TO authenticated;
GRANT UPDATE (last_contacted_at, unsubscribed_at, updated_at) ON public.marketing_contacts TO authenticated;

CREATE POLICY espr_admin_read ON public.marketing_contacts AS PERMISSIVE FOR SELECT TO authenticated
    USING ((SELECT private.espr_is_admin()));
CREATE POLICY espr_admin_update ON public.marketing_contacts AS PERMISSIVE FOR UPDATE TO authenticated
    USING ((SELECT private.espr_is_admin())) WITH CHECK ((SELECT private.espr_is_admin()));

-- Save (or withdraw) consent for the caller. Phone: international (+...) or Ghana local (0XXXXXXXXX).
CREATE FUNCTION private.espr_save_marketing_consent(p_phone text, p_name text, p_source text, p_cart jsonb, p_subscribe boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_phone text := regexp_replace(coalesce(p_phone, ''), '[\s().-]', '', 'g');
    v_name text := NULLIF(left(btrim(coalesce(p_name, '')), 80), '');
    v_cart jsonb;
BEGIN
    IF v_user IS NULL THEN RAISE EXCEPTION 'Sign-in required'; END IF;
    IF p_source IS NULL OR p_source NOT IN ('deals', 'checkout') THEN RAISE EXCEPTION 'Invalid source'; END IF;
    IF v_phone ~ '^0[2-5][0-9]{8}$' THEN v_phone := '+233' || substr(v_phone, 2); END IF;
    IF v_phone ~ '^00[1-9]' THEN v_phone := '+' || substr(v_phone, 3); END IF;
    IF v_phone !~ '^\+[1-9][0-9]{7,14}$' THEN RAISE EXCEPTION 'Invalid phone'; END IF;

    IF NOT coalesce(p_subscribe, false) THEN
        -- Un-ticking the box withdraws consent given from this session.
        UPDATE public.marketing_contacts SET unsubscribed_at = now(), updated_at = now()
        WHERE phone = v_phone AND user_id = v_user AND unsubscribed_at IS NULL;
        RETURN;
    END IF;

    -- Abuse guard: one session cannot sign up many numbers.
    IF (SELECT count(*) FROM public.marketing_contacts WHERE user_id = v_user AND phone <> v_phone) >= 3 THEN
        RAISE EXCEPTION 'Too many sign-ups';
    END IF;

    IF p_source = 'checkout' THEN
        IF jsonb_typeof(p_cart) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid cart'; END IF;
        SELECT coalesce(jsonb_agg(jsonb_build_object(
                   'name', left(btrim(e->>'name'), 120),
                   'quantity', CASE WHEN (e->>'quantity') ~ '^[0-9]{1,2}$' THEN greatest((e->>'quantity')::int, 1) ELSE 1 END)), '[]'::jsonb)
          INTO v_cart
          FROM (SELECT e FROM jsonb_array_elements(p_cart) AS t(e)
                WHERE jsonb_typeof(e) = 'object' AND coalesce(btrim(e->>'name'), '') <> '' LIMIT 20) s;
    END IF;

    INSERT INTO public.marketing_contacts AS m (user_id, phone, name, source, checkout_started_at, cart_summary)
    VALUES (v_user, v_phone, v_name, p_source, CASE WHEN p_source = 'checkout' THEN now() END, v_cart)
    ON CONFLICT (phone) DO UPDATE SET
        user_id = EXCLUDED.user_id,
        name = coalesce(EXCLUDED.name, m.name),
        source = EXCLUDED.source,
        consented_at = now(),
        unsubscribed_at = NULL,
        checkout_started_at = coalesce(EXCLUDED.checkout_started_at, m.checkout_started_at),
        cart_summary = coalesce(EXCLUDED.cart_summary, m.cart_summary),
        updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION private.espr_save_marketing_consent(text, text, text, jsonb, boolean) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.espr_save_marketing_consent(text, text, text, jsonb, boolean) TO authenticated;

CREATE FUNCTION public.save_marketing_consent(p_phone text, p_name text, p_source text, p_cart jsonb, p_subscribe boolean)
RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.espr_save_marketing_consent(p_phone, p_name, p_source, p_cart, p_subscribe); $$;
REVOKE ALL ON FUNCTION public.save_marketing_consent(text, text, text, jsonb, boolean) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.save_marketing_consent(text, text, text, jsonb, boolean) TO authenticated;

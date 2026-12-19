-- Email marketing (owner approval 2026-12-18: "Do all as you recommend… I approve all others also").
-- Reuses public.marketing_contacts (DATABASE_REGISTRY.md: reuse before adding tables):
--  * contacts may now be an email address, a phone number or both; email stored lowercased, unique;
--  * new source 'newsletter' (email sign-up in the store footer); 'checkout' covers both channels;
--  * public.save_email_consent: the caller (guest sessions included) signs an email up, or withdraws
--    it, with the same abuse guard and cart summary rules as WhatsApp;
--  * public.espr_unsubscribe_marketing: signed unsubscribe links (store server only, service_role).
-- Admins keep their existing read/update rights. Nothing is sent from the database.

ALTER TABLE public.marketing_contacts ALTER COLUMN phone DROP NOT NULL;
ALTER TABLE public.marketing_contacts ADD COLUMN email text UNIQUE
    CHECK (email IS NULL OR (email = lower(email) AND char_length(email) <= 254 AND email ~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$'));
ALTER TABLE public.marketing_contacts ADD CONSTRAINT marketing_contacts_reachable CHECK (phone IS NOT NULL OR email IS NOT NULL);
ALTER TABLE public.marketing_contacts DROP CONSTRAINT marketing_contacts_source_check;
ALTER TABLE public.marketing_contacts ADD CONSTRAINT marketing_contacts_source_check CHECK (source IN ('deals', 'checkout', 'newsletter'));
COMMENT ON TABLE public.marketing_contacts IS 'People who agreed to offers or a checkout reminder by WhatsApp or email. Written only via save_marketing_consent / save_email_consent.';

CREATE FUNCTION private.espr_save_email_consent(p_email text, p_name text, p_source text, p_cart jsonb, p_subscribe boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_email text := lower(btrim(coalesce(p_email, '')));
    v_name text := NULLIF(left(btrim(coalesce(p_name, '')), 80), '');
    v_cart jsonb;
BEGIN
    IF v_user IS NULL THEN RAISE EXCEPTION 'Sign-in required'; END IF;
    IF p_source IS NULL OR p_source NOT IN ('newsletter', 'checkout') THEN RAISE EXCEPTION 'Invalid source'; END IF;
    IF char_length(v_email) > 254 OR v_email !~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$' THEN RAISE EXCEPTION 'Invalid email'; END IF;

    IF NOT coalesce(p_subscribe, false) THEN
        UPDATE public.marketing_contacts SET unsubscribed_at = now(), updated_at = now()
        WHERE email = v_email AND user_id = v_user AND unsubscribed_at IS NULL;
        RETURN;
    END IF;

    IF (SELECT count(*) FROM public.marketing_contacts WHERE user_id = v_user AND email IS NOT NULL AND email <> v_email) >= 3 THEN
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

    INSERT INTO public.marketing_contacts AS m (user_id, email, name, source, checkout_started_at, cart_summary)
    VALUES (v_user, v_email, v_name, p_source, CASE WHEN p_source = 'checkout' THEN now() END, v_cart)
    ON CONFLICT (email) DO UPDATE SET
        user_id = EXCLUDED.user_id,
        name = coalesce(EXCLUDED.name, m.name),
        source = CASE WHEN m.source = 'newsletter' AND EXCLUDED.source = 'checkout' THEN 'checkout' ELSE EXCLUDED.source END,
        consented_at = now(),
        unsubscribed_at = NULL,
        checkout_started_at = coalesce(EXCLUDED.checkout_started_at, m.checkout_started_at),
        cart_summary = coalesce(EXCLUDED.cart_summary, m.cart_summary),
        updated_at = now();
END;
$$;

CREATE FUNCTION public.save_email_consent(p_email text, p_name text, p_source text, p_cart jsonb, p_subscribe boolean)
RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.espr_save_email_consent(p_email, p_name, p_source, p_cart, p_subscribe); $$;

-- Signed unsubscribe link (email footer and the List-Unsubscribe one-click header). Store server only.
CREATE FUNCTION public.espr_unsubscribe_marketing(p_contact_id uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = ''
AS $$
    WITH u AS (
        UPDATE public.marketing_contacts SET unsubscribed_at = coalesce(unsubscribed_at, now()), updated_at = now()
        WHERE id = p_contact_id RETURNING 1
    ) SELECT EXISTS (SELECT 1 FROM u);
$$;

REVOKE ALL ON FUNCTION private.espr_save_email_consent(text, text, text, jsonb, boolean) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.save_email_consent(text, text, text, jsonb, boolean) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.espr_unsubscribe_marketing(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.espr_save_email_consent(text, text, text, jsonb, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_email_consent(text, text, text, jsonb, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.espr_unsubscribe_marketing(uuid) TO service_role;

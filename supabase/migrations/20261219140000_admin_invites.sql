-- Admin invite links (owner request and approval 2026-12-19): a super admin creates a link for one
-- email and role; the person opens it, creates an account or signs in with that email, and joins
-- the dashboard. Links are single use, expire after 7 days and can be withdrawn.
--
-- public.admin_invites: only a SHA-256 hash of each link's secret is stored; RLS is on with no
-- policies, so the table is reachable only through the routines below.
-- 1. private.espr_create_admin_invite(email, role): super admins; returns the secret once.
--    Any open invite for the same email is withdrawn.
-- 2. private.espr_admin_invites(): open invites (super admins).
-- 3. private.espr_revoke_admin_invite(id): withdraw an invite (super admins).
-- 4. private.espr_admin_invite_info(secret): what the link is for and whether it can be used
--    (signed-in accounts holding the link; shows the invited email and role only).
-- 5. private.espr_accept_admin_invite(secret): the signed-in account whose confirmed email matches
--    gets the role; an existing super admin is never downgraded.

CREATE TABLE public.admin_invites (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    token_hash text NOT NULL UNIQUE,
    email text NOT NULL CHECK (email = lower(email) AND email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' AND length(email) <= 254),
    role text NOT NULL CHECK (role IN ('owner', 'admin')),
    created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL DEFAULT now() + interval '7 days',
    accepted_at timestamptz,
    accepted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    revoked_at timestamptz,
    CHECK (expires_at > created_at)
);
CREATE INDEX admin_invites_email_idx ON public.admin_invites (email) WHERE accepted_at IS NULL AND revoked_at IS NULL;
ALTER TABLE public.admin_invites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.admin_invites FROM PUBLIC, anon, authenticated;

CREATE FUNCTION private.espr_invite_hash(p_secret text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$ SELECT encode(sha256(convert_to(coalesce(p_secret, ''), 'UTF8')), 'hex'); $$;

CREATE FUNCTION private.espr_create_admin_invite(p_email text, p_role text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_email text := lower(btrim(coalesce(p_email, '')));
    v_secret text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
BEGIN
    IF auth.uid() IS NULL OR NOT private.espr_is_owner() THEN RAISE EXCEPTION 'Unauthorized'; END IF;
    IF p_role NOT IN ('owner', 'admin') THEN RAISE EXCEPTION 'Unknown role'; END IF;
    IF v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR length(v_email) > 254 THEN RAISE EXCEPTION 'Enter a valid email'; END IF;
    IF (SELECT count(*) FROM public.admin_invites WHERE created_at > now() - interval '1 day') >= 50 THEN RAISE EXCEPTION 'Too many invites today'; END IF;
    UPDATE public.admin_invites SET revoked_at = now() WHERE email = v_email AND accepted_at IS NULL AND revoked_at IS NULL;
    INSERT INTO public.admin_invites (token_hash, email, role, created_by) VALUES (private.espr_invite_hash(v_secret), v_email, p_role, auth.uid());
    RETURN v_secret;
END;
$$;

CREATE FUNCTION private.espr_admin_invites()
RETURNS TABLE (id uuid, email text, role text, created_at timestamptz, expires_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL OR NOT private.espr_is_owner() THEN RAISE EXCEPTION 'Unauthorized'; END IF;
    RETURN QUERY SELECT i.id, i.email, i.role, i.created_at, i.expires_at FROM public.admin_invites i
    WHERE i.accepted_at IS NULL AND i.revoked_at IS NULL AND i.expires_at > now() ORDER BY i.created_at DESC;
END;
$$;

CREATE FUNCTION private.espr_revoke_admin_invite(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL OR NOT private.espr_is_owner() THEN RAISE EXCEPTION 'Unauthorized'; END IF;
    UPDATE public.admin_invites SET revoked_at = now() WHERE id = p_id AND accepted_at IS NULL AND revoked_at IS NULL;
END;
$$;

CREATE FUNCTION private.espr_admin_invite_info(p_secret text)
RETURNS TABLE (email text, role text, status text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
    SELECT i.email, i.role,
           CASE WHEN i.accepted_at IS NOT NULL THEN 'used' WHEN i.revoked_at IS NOT NULL THEN 'withdrawn'
                WHEN i.expires_at <= now() THEN 'expired' ELSE 'open' END
    FROM public.admin_invites i
    WHERE p_secret ~ '^[0-9a-f]{64}$' AND i.token_hash = private.espr_invite_hash(p_secret);
$$;

CREATE FUNCTION private.espr_accept_admin_invite(p_secret text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_invite public.admin_invites%ROWTYPE;
    v_email text;
BEGIN
    IF v_user IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
    SELECT * INTO v_invite FROM public.admin_invites
    WHERE coalesce(p_secret, '') ~ '^[0-9a-f]{64}$' AND token_hash = private.espr_invite_hash(p_secret) FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Invite not found'; END IF;
    IF v_invite.accepted_at IS NOT NULL THEN
        IF v_invite.accepted_by = v_user THEN RETURN (SELECT CASE WHEN bool_or(role = 'owner') THEN 'owner' ELSE 'admin' END FROM public.user_roles WHERE user_id = v_user AND role IN ('owner', 'admin')); END IF;
        RAISE EXCEPTION 'Invite already used';
    END IF;
    IF v_invite.revoked_at IS NOT NULL THEN RAISE EXCEPTION 'Invite withdrawn'; END IF;
    IF v_invite.expires_at <= now() THEN RAISE EXCEPTION 'Invite expired'; END IF;
    SELECT lower(u.email) INTO v_email FROM auth.users u
    WHERE u.id = v_user AND u.email_confirmed_at IS NOT NULL AND NOT coalesce(u.is_anonymous, false);
    IF v_email IS NULL OR v_email <> v_invite.email THEN RAISE EXCEPTION 'Wrong account'; END IF;
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = v_user) THEN RAISE EXCEPTION 'Wrong account'; END IF;
    IF v_invite.role = 'owner' THEN
        DELETE FROM public.user_roles WHERE user_id = v_user AND role = 'admin';
        INSERT INTO public.user_roles (user_id, role) VALUES (v_user, 'owner') ON CONFLICT DO NOTHING;
    ELSIF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = v_user AND role = 'owner') THEN
        INSERT INTO public.user_roles (user_id, role) VALUES (v_user, 'admin') ON CONFLICT DO NOTHING;
    END IF;
    UPDATE public.admin_invites SET accepted_at = now(), accepted_by = v_user WHERE id = v_invite.id;
    RETURN (SELECT CASE WHEN bool_or(role = 'owner') THEN 'owner' ELSE 'admin' END FROM public.user_roles WHERE user_id = v_user AND role IN ('owner', 'admin'));
END;
$$;

CREATE FUNCTION public.create_admin_invite(p_email text, p_role text)
RETURNS text LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.espr_create_admin_invite(p_email, p_role); $$;
CREATE FUNCTION public.admin_invites_open()
RETURNS TABLE (id uuid, email text, role text, created_at timestamptz, expires_at timestamptz)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$ SELECT * FROM private.espr_admin_invites(); $$;
CREATE FUNCTION public.revoke_admin_invite(p_id uuid)
RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.espr_revoke_admin_invite(p_id); $$;
CREATE FUNCTION public.admin_invite_info(p_secret text)
RETURNS TABLE (email text, role text, status text)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$ SELECT * FROM private.espr_admin_invite_info(p_secret); $$;
CREATE FUNCTION public.accept_admin_invite(p_secret text)
RETURNS text LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.espr_accept_admin_invite(p_secret); $$;

REVOKE ALL ON FUNCTION private.espr_invite_hash(text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_create_admin_invite(text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_admin_invites() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_revoke_admin_invite(uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_admin_invite_info(text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_accept_admin_invite(text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.create_admin_invite(text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_invites_open() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.revoke_admin_invite(uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_invite_info(text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.accept_admin_invite(text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.espr_create_admin_invite(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION private.espr_admin_invites() TO authenticated;
GRANT EXECUTE ON FUNCTION private.espr_revoke_admin_invite(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.espr_admin_invite_info(text) TO authenticated;
GRANT EXECUTE ON FUNCTION private.espr_accept_admin_invite(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_admin_invite(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_invites_open() TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_admin_invite(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_invite_info(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_admin_invite(text) TO authenticated;

-- Team workspace (owner approval 2026-12-20): member names in the team list and an append-only
-- history of team changes (ALL_SYSTEMS.md section 9: actor, time and subject of sensitive changes).
--
-- public.audit_events: append-only security history. Rows are written only by the team routines
-- below (SECURITY DEFINER); RLS is on with no policies, no direct grants, and a trigger refuses
-- UPDATE and DELETE. Actor and subject are kept as plain ids plus email snapshots (no foreign
-- keys), so history survives account deletion. Starts with team actions only.
-- 1. private.espr_audit(...): internal writer (no grants).
-- 2. admin_team() now also returns full_name (signature change: dropped and recreated).
-- 3. set_admin_role, remove_admin and the invite routines record what they changed.
-- 4. admin_team_history(user_id, limit): recent team changes, optionally for one person (super admins).

CREATE TABLE public.audit_events (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    occurred_at timestamptz NOT NULL DEFAULT now(),
    actor_id uuid,
    actor_email text,
    action text NOT NULL CHECK (action IN ('team.role_set', 'team.removed', 'team.invite_created', 'team.invite_withdrawn', 'team.invite_accepted')),
    subject_user_id uuid,
    subject_email text,
    role text CHECK (role IN ('owner', 'admin')),
    previous_role text CHECK (previous_role IN ('owner', 'admin'))
);
CREATE INDEX audit_events_occurred_idx ON public.audit_events (occurred_at DESC);
CREATE INDEX audit_events_subject_idx ON public.audit_events (subject_user_id, occurred_at DESC) WHERE subject_user_id IS NOT NULL;
ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.audit_events FROM PUBLIC, anon, authenticated;

CREATE FUNCTION private.espr_audit_append_only()
RETURNS trigger LANGUAGE plpgsql SET search_path = ''
AS $$ BEGIN RAISE EXCEPTION 'History cannot be changed'; END; $$;
CREATE TRIGGER audit_events_append_only BEFORE UPDATE OR DELETE ON public.audit_events
FOR EACH ROW EXECUTE FUNCTION private.espr_audit_append_only();
CREATE TRIGGER audit_events_no_truncate BEFORE TRUNCATE ON public.audit_events
FOR EACH STATEMENT EXECUTE FUNCTION private.espr_audit_append_only();

CREATE FUNCTION private.espr_audit(p_action text, p_subject uuid, p_subject_email text, p_role text, p_previous text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = ''
AS $$
    INSERT INTO public.audit_events (actor_id, actor_email, action, subject_user_id, subject_email, role, previous_role)
    SELECT auth.uid(), (SELECT lower(u.email) FROM auth.users u WHERE u.id = auth.uid()), p_action, p_subject, lower(p_subject_email), p_role, p_previous;
$$;

CREATE FUNCTION private.espr_team_role(p_user uuid)
RETURNS text LANGUAGE sql STABLE SET search_path = ''
AS $$ SELECT CASE WHEN bool_or(role = 'owner') THEN 'owner' WHEN bool_or(role = 'admin') THEN 'admin' END FROM public.user_roles WHERE user_id = p_user AND role IN ('owner', 'admin'); $$;

DROP FUNCTION public.admin_team();
DROP FUNCTION private.espr_admin_team();
CREATE FUNCTION private.espr_admin_team()
RETURNS TABLE (user_id uuid, email text, full_name text, role text, added_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL OR NOT private.espr_is_owner() THEN RAISE EXCEPTION 'Unauthorized'; END IF;
    RETURN QUERY
    SELECT r.user_id, u.email::text, coalesce(nullif(btrim(p.full_name), ''), ''), CASE WHEN bool_or(r.role = 'owner') THEN 'owner' ELSE 'admin' END, min(r.created_at)
    FROM public.user_roles r JOIN auth.users u ON u.id = r.user_id LEFT JOIN public.profiles p ON p.id = r.user_id
    WHERE r.role IN ('owner', 'admin')
    GROUP BY r.user_id, u.email, p.full_name
    ORDER BY 4 DESC, 2;
END;
$$;
CREATE FUNCTION public.admin_team()
RETURNS TABLE (user_id uuid, email text, full_name text, role text, added_at timestamptz)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$ SELECT * FROM private.espr_admin_team(); $$;

CREATE OR REPLACE FUNCTION private.espr_set_admin_role(p_email text, p_role text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_email text := lower(btrim(coalesce(p_email, '')));
    v_user uuid;
    v_previous text;
BEGIN
    IF auth.uid() IS NULL OR NOT private.espr_is_owner() THEN RAISE EXCEPTION 'Unauthorized'; END IF;
    IF p_role NOT IN ('owner', 'admin') THEN RAISE EXCEPTION 'Unknown role'; END IF;
    IF v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN RAISE EXCEPTION 'Enter a valid email'; END IF;
    SELECT u.id INTO v_user FROM auth.users u
    WHERE lower(u.email) = v_email AND NOT coalesce(u.is_anonymous, false)
    LIMIT 1;
    IF v_user IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = v_user) THEN RAISE EXCEPTION 'No account with that email'; END IF;
    -- Serialise team changes so two super admins can never remove the last one together.
    PERFORM 1 FROM public.user_roles WHERE role = 'owner' FOR UPDATE;
    v_previous := private.espr_team_role(v_user);
    IF p_role = 'admin' AND v_previous = 'owner' AND (SELECT count(*) FROM public.user_roles WHERE role = 'owner') <= 1 THEN
        RAISE EXCEPTION 'Keep at least one super admin';
    END IF;
    DELETE FROM public.user_roles WHERE user_id = v_user AND role IN ('owner', 'admin') AND role <> p_role;
    INSERT INTO public.user_roles (user_id, role) VALUES (v_user, p_role) ON CONFLICT DO NOTHING;
    IF v_previous IS DISTINCT FROM p_role THEN PERFORM private.espr_audit('team.role_set', v_user, v_email, p_role, v_previous); END IF;
    RETURN v_user;
END;
$$;

CREATE OR REPLACE FUNCTION private.espr_remove_admin(p_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_previous text;
BEGIN
    IF auth.uid() IS NULL OR NOT private.espr_is_owner() THEN RAISE EXCEPTION 'Unauthorized'; END IF;
    PERFORM 1 FROM public.user_roles WHERE role = 'owner' FOR UPDATE;
    v_previous := private.espr_team_role(p_user_id);
    IF v_previous = 'owner' AND (SELECT count(*) FROM public.user_roles WHERE role = 'owner') <= 1 THEN
        RAISE EXCEPTION 'Keep at least one super admin';
    END IF;
    DELETE FROM public.user_roles WHERE user_id = p_user_id AND role IN ('owner', 'admin');
    IF v_previous IS NOT NULL THEN
        PERFORM private.espr_audit('team.removed', p_user_id, (SELECT u.email FROM auth.users u WHERE u.id = p_user_id), NULL, v_previous);
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION private.espr_create_admin_invite(p_email text, p_role text)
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
    PERFORM private.espr_audit('team.invite_created', NULL, v_email, p_role, NULL);
    RETURN v_secret;
END;
$$;

CREATE OR REPLACE FUNCTION private.espr_revoke_admin_invite(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_invite public.admin_invites%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL OR NOT private.espr_is_owner() THEN RAISE EXCEPTION 'Unauthorized'; END IF;
    UPDATE public.admin_invites SET revoked_at = now() WHERE id = p_id AND accepted_at IS NULL AND revoked_at IS NULL
    RETURNING * INTO v_invite;
    IF FOUND THEN PERFORM private.espr_audit('team.invite_withdrawn', NULL, v_invite.email, v_invite.role, NULL); END IF;
END;
$$;

CREATE OR REPLACE FUNCTION private.espr_accept_admin_invite(p_secret text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_invite public.admin_invites%ROWTYPE;
    v_email text;
    v_previous text;
BEGIN
    IF v_user IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
    SELECT * INTO v_invite FROM public.admin_invites
    WHERE coalesce(p_secret, '') ~ '^[0-9a-f]{64}$' AND token_hash = private.espr_invite_hash(p_secret) FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Invite not found'; END IF;
    IF v_invite.accepted_at IS NOT NULL THEN
        IF v_invite.accepted_by = v_user THEN RETURN private.espr_team_role(v_user); END IF;
        RAISE EXCEPTION 'Invite already used';
    END IF;
    IF v_invite.revoked_at IS NOT NULL THEN RAISE EXCEPTION 'Invite withdrawn'; END IF;
    IF v_invite.expires_at <= now() THEN RAISE EXCEPTION 'Invite expired'; END IF;
    SELECT lower(u.email) INTO v_email FROM auth.users u
    WHERE u.id = v_user AND u.email_confirmed_at IS NOT NULL AND NOT coalesce(u.is_anonymous, false);
    IF v_email IS NULL OR v_email <> v_invite.email THEN RAISE EXCEPTION 'Wrong account'; END IF;
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = v_user) THEN RAISE EXCEPTION 'Wrong account'; END IF;
    v_previous := private.espr_team_role(v_user);
    IF v_invite.role = 'owner' THEN
        DELETE FROM public.user_roles WHERE user_id = v_user AND role = 'admin';
        INSERT INTO public.user_roles (user_id, role) VALUES (v_user, 'owner') ON CONFLICT DO NOTHING;
    ELSIF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = v_user AND role = 'owner') THEN
        INSERT INTO public.user_roles (user_id, role) VALUES (v_user, 'admin') ON CONFLICT DO NOTHING;
    END IF;
    UPDATE public.admin_invites SET accepted_at = now(), accepted_by = v_user WHERE id = v_invite.id;
    PERFORM private.espr_audit('team.invite_accepted', v_user, v_email, private.espr_team_role(v_user), v_previous);
    RETURN private.espr_team_role(v_user);
END;
$$;

CREATE FUNCTION private.espr_team_history(p_user_id uuid, p_limit integer)
RETURNS TABLE (id bigint, occurred_at timestamptz, actor_email text, action text, subject_user_id uuid, subject_email text, role text, previous_role text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL OR NOT private.espr_is_owner() THEN RAISE EXCEPTION 'Unauthorized'; END IF;
    RETURN QUERY
    SELECT e.id, e.occurred_at, e.actor_email, e.action, e.subject_user_id, e.subject_email, e.role, e.previous_role
    FROM public.audit_events e
    WHERE e.action LIKE 'team.%' AND (p_user_id IS NULL OR e.subject_user_id = p_user_id
          OR (e.subject_user_id IS NULL AND e.subject_email = (SELECT lower(u.email) FROM auth.users u WHERE u.id = p_user_id)))
    ORDER BY e.occurred_at DESC, e.id DESC
    LIMIT least(greatest(coalesce(p_limit, 20), 1), 100);
END;
$$;
CREATE FUNCTION public.admin_team_history(p_user_id uuid DEFAULT NULL, p_limit integer DEFAULT 20)
RETURNS TABLE (id bigint, occurred_at timestamptz, actor_email text, action text, subject_user_id uuid, subject_email text, role text, previous_role text)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$ SELECT * FROM private.espr_team_history(p_user_id, p_limit); $$;

REVOKE ALL ON FUNCTION private.espr_audit_append_only() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_audit(text, uuid, text, text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_team_role(uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_admin_team() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_team() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_team_history(uuid, integer) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_team_history(uuid, integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.espr_admin_team() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_team() TO authenticated;
GRANT EXECUTE ON FUNCTION private.espr_team_history(uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_team_history(uuid, integer) TO authenticated;

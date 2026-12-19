-- Admin team (owner request 2026-12-19): super admins (role 'owner') manage who can use the
-- dashboard; admins (role 'admin') run the store but cannot add or remove users.
-- No new table: roles stay in public.user_roles. The person signs up for an account first,
-- then a super admin gives that account dashboard access by email.
--
-- 1. private.espr_is_owner(): the caller is a super admin.
-- 2. private.espr_admin_team(): super admins and admins with their emails (super admins only).
-- 3. private.espr_set_admin_role(email, role): gives an existing account 'owner' or 'admin',
--    replacing its other dashboard role. The last super admin can never be downgraded.
-- 4. private.espr_remove_admin(user_id): removes dashboard access; the last super admin is kept.
-- Public wrappers run as the caller; each routine checks the super admin role itself.

CREATE FUNCTION private.espr_is_owner()
RETURNS boolean LANGUAGE sql STABLE SET search_path = ''
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = (SELECT auth.uid()) AND role = 'owner'); $$;

CREATE FUNCTION private.espr_admin_team()
RETURNS TABLE (user_id uuid, email text, role text, added_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL OR NOT private.espr_is_owner() THEN RAISE EXCEPTION 'Unauthorized'; END IF;
    RETURN QUERY
    SELECT r.user_id, u.email::text, CASE WHEN bool_or(r.role = 'owner') THEN 'owner' ELSE 'admin' END, min(r.created_at)
    FROM public.user_roles r JOIN auth.users u ON u.id = r.user_id
    WHERE r.role IN ('owner', 'admin')
    GROUP BY r.user_id, u.email
    ORDER BY 3 DESC, 2;
END;
$$;

CREATE FUNCTION private.espr_set_admin_role(p_email text, p_role text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_email text := lower(btrim(coalesce(p_email, '')));
    v_user uuid;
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
    IF p_role = 'admin' AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = v_user AND role = 'owner')
       AND (SELECT count(*) FROM public.user_roles WHERE role = 'owner') <= 1 THEN
        RAISE EXCEPTION 'Keep at least one super admin';
    END IF;
    DELETE FROM public.user_roles WHERE user_id = v_user AND role IN ('owner', 'admin') AND role <> p_role;
    INSERT INTO public.user_roles (user_id, role) VALUES (v_user, p_role) ON CONFLICT DO NOTHING;
    RETURN v_user;
END;
$$;

CREATE FUNCTION private.espr_remove_admin(p_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL OR NOT private.espr_is_owner() THEN RAISE EXCEPTION 'Unauthorized'; END IF;
    PERFORM 1 FROM public.user_roles WHERE role = 'owner' FOR UPDATE;
    IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = p_user_id AND role = 'owner')
       AND (SELECT count(*) FROM public.user_roles WHERE role = 'owner') <= 1 THEN
        RAISE EXCEPTION 'Keep at least one super admin';
    END IF;
    DELETE FROM public.user_roles WHERE user_id = p_user_id AND role IN ('owner', 'admin');
END;
$$;

CREATE FUNCTION public.admin_team()
RETURNS TABLE (user_id uuid, email text, role text, added_at timestamptz)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$ SELECT * FROM private.espr_admin_team(); $$;
CREATE FUNCTION public.set_admin_role(p_email text, p_role text)
RETURNS uuid LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.espr_set_admin_role(p_email, p_role); $$;
CREATE FUNCTION public.remove_admin(p_user_id uuid)
RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.espr_remove_admin(p_user_id); $$;

REVOKE ALL ON FUNCTION private.espr_is_owner() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_admin_team() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_set_admin_role(text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_remove_admin(uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_team() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.set_admin_role(text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.remove_admin(uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.espr_is_owner() TO authenticated;
GRANT EXECUTE ON FUNCTION private.espr_admin_team() TO authenticated;
GRANT EXECUTE ON FUNCTION private.espr_set_admin_role(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION private.espr_remove_admin(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_team() TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_admin_role(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_admin(uuid) TO authenticated;

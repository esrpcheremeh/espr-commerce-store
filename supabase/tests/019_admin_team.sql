-- Assertions for 20261219130000_admin_team. Users: ...0a admin, ...0b customer, ...0c becomes a super admin.
UPDATE auth.users SET email = 'admin.a@example.com' WHERE id = '00000000-0000-0000-0000-00000000000a';
UPDATE auth.users SET email = 'Person.B@Example.com' WHERE id = '00000000-0000-0000-0000-00000000000b';
UPDATE auth.users SET email = 'owner.c@example.com' WHERE id = '00000000-0000-0000-0000-00000000000c';
INSERT INTO public.user_roles(user_id, role) VALUES ('00000000-0000-0000-0000-00000000000c', 'owner');

SET ROLE anon;
DO $$ BEGIN
  BEGIN PERFORM * FROM public.admin_team(); RAISE EXCEPTION 'FAIL T190: visitor listed the team';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T190 visitors cannot call team routines'; END;
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$ BEGIN
  BEGIN PERFORM * FROM public.admin_team(); RAISE EXCEPTION 'FAIL T191: admin listed the team';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Unauthorized' THEN RAISE; END IF; END;
  BEGIN PERFORM public.set_admin_role('person.b@example.com', 'admin'); RAISE EXCEPTION 'FAIL T191: admin added a user';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Unauthorized' THEN RAISE; END IF; END;
  BEGIN PERFORM public.remove_admin('00000000-0000-0000-0000-00000000000c'); RAISE EXCEPTION 'FAIL T191: admin removed a super admin';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Unauthorized' THEN RAISE; END IF; END;
  RAISE NOTICE 'PASS T191 admins cannot list, add or remove dashboard users';
END $$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
DO $$
DECLARE b uuid := '00000000-0000-0000-0000-00000000000b'; c uuid := '00000000-0000-0000-0000-00000000000c';
BEGIN
  IF (SELECT count(*) FROM public.admin_team()) <> 2 OR (SELECT role FROM public.admin_team() WHERE user_id = c) <> 'owner'
     OR (SELECT role FROM public.admin_team() WHERE email = 'admin.a@example.com') <> 'admin' THEN RAISE EXCEPTION 'FAIL T192: team list wrong'; END IF;
  RAISE NOTICE 'PASS T192 super admins see the team with roles';

  IF public.set_admin_role('  PERSON.b@example.com ', 'admin') <> b THEN RAISE EXCEPTION 'FAIL T193: wrong account'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.admin_team() WHERE user_id = b AND role = 'admin') THEN RAISE EXCEPTION 'FAIL T193: admin not added'; END IF;
  BEGIN PERFORM public.set_admin_role('nobody@example.com', 'admin'); RAISE EXCEPTION 'FAIL T193: unknown email accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'No account with that email' THEN RAISE; END IF; END;
  BEGIN PERFORM public.set_admin_role('person.b@example.com', 'staff'); RAISE EXCEPTION 'FAIL T193: other role accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Unknown role' THEN RAISE; END IF; END;
  RAISE NOTICE 'PASS T193 super admins add admins by email; unknown accounts and roles are refused';

  PERFORM public.set_admin_role('person.b@example.com', 'owner');
  IF (SELECT role FROM public.admin_team() WHERE user_id = b) <> 'owner' THEN RAISE EXCEPTION 'FAIL T194: not promoted'; END IF;
  PERFORM public.set_admin_role('person.b@example.com', 'admin');
  IF (SELECT role FROM public.admin_team() WHERE user_id = b) <> 'admin' THEN RAISE EXCEPTION 'FAIL T194: not changed back'; END IF;
  RAISE NOTICE 'PASS T194 roles change between super admin and admin';

  PERFORM public.remove_admin(b);
  IF EXISTS (SELECT 1 FROM public.admin_team() WHERE user_id = b) THEN RAISE EXCEPTION 'FAIL T195: access not removed'; END IF;
  BEGIN PERFORM public.set_admin_role('owner.c@example.com', 'admin'); RAISE EXCEPTION 'FAIL T195: last super admin downgraded';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Keep at least one super admin' THEN RAISE; END IF; END;
  BEGIN PERFORM public.remove_admin(c); RAISE EXCEPTION 'FAIL T195: last super admin removed';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Keep at least one super admin' THEN RAISE; END IF; END;
  RAISE NOTICE 'PASS T195 access can be removed; the last super admin is always kept';
END $$;
RESET ROLE;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = '00000000-0000-0000-0000-00000000000b' AND role = 'customer') THEN
    RAISE EXCEPTION 'FAIL T196: removing dashboard access removed the customer role';
  END IF;
  RAISE NOTICE 'PASS T196 customer accounts keep shopping after dashboard access is removed';
END $$;

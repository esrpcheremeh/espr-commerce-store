-- Assertions for 20261219140000_admin_invites. After 019: ...0c super admin, ...0a admin, ...0b customer.
UPDATE auth.users SET email_confirmed_at = now() WHERE id = '00000000-0000-0000-0000-00000000000a';
CREATE TEMP TABLE t_inv (k text PRIMARY KEY, secret text);
GRANT ALL ON t_inv TO anon, authenticated;

SET ROLE anon;
DO $$ BEGIN
  BEGIN PERFORM public.create_admin_invite('x@example.com', 'admin'); RAISE EXCEPTION 'FAIL T200: visitor created an invite';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM * FROM public.admin_invite_info('x'); RAISE EXCEPTION 'FAIL T200: visitor read invite details';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  RAISE NOTICE 'PASS T200 visitors cannot create invites or read invite details';
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$ BEGIN
  BEGIN PERFORM public.create_admin_invite('x@example.com', 'admin'); RAISE EXCEPTION 'FAIL T201: admin created an invite';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Unauthorized' THEN RAISE; END IF; END;
  BEGIN PERFORM * FROM public.admin_invites_open(); RAISE EXCEPTION 'FAIL T201: admin listed invites';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Unauthorized' THEN RAISE; END IF; END;
  BEGIN PERFORM 1 FROM public.admin_invites; RAISE EXCEPTION 'FAIL T201: admin read the invite table';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  IF EXISTS (SELECT 1 FROM public.admin_invite_info('not-a-secret')) THEN RAISE EXCEPTION 'FAIL T201: garbage link matched'; END IF;
  RAISE NOTICE 'PASS T201 only super admins create or list invites; the table is closed';
END $$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
DO $$
DECLARE s text;
BEGIN
  s := public.create_admin_invite('  PERSON.B@example.com ', 'owner');
  IF s !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'FAIL T202: secret format %', s; END IF;
  INSERT INTO t_inv VALUES ('b', s);
  IF (SELECT status FROM public.admin_invite_info(s)) <> 'open' OR (SELECT email FROM public.admin_invite_info(s)) <> 'person.b@example.com'
     OR (SELECT role FROM public.admin_invite_info(s)) <> 'owner' THEN RAISE EXCEPTION 'FAIL T202: invite info wrong'; END IF;
  IF (SELECT count(*) FROM public.admin_invites_open()) <> 1 THEN RAISE EXCEPTION 'FAIL T202: open list wrong'; END IF;
  RAISE NOTICE 'PASS T202 super admins create a one-time link for an email and role';
END $$;
RESET ROLE;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.admin_invites WHERE token_hash = (SELECT secret FROM t_inv WHERE k = 'b')) THEN RAISE EXCEPTION 'FAIL T203: secret stored in plain text'; END IF;
  RAISE NOTICE 'PASS T203 only a hash of the link is stored';
END $$;

SET ROLE anon;
DO $$ BEGIN
  BEGIN PERFORM public.accept_admin_invite((SELECT secret FROM t_inv WHERE k = 'b')); RAISE EXCEPTION 'FAIL T204: visitor accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$ BEGIN
  BEGIN PERFORM public.accept_admin_invite((SELECT secret FROM t_inv WHERE k = 'b')); RAISE EXCEPTION 'FAIL T204: another account accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Wrong account' THEN RAISE; END IF; END;
END $$;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
DO $$ BEGIN
  BEGIN PERFORM public.accept_admin_invite((SELECT secret FROM t_inv WHERE k = 'b')); RAISE EXCEPTION 'FAIL T204: unconfirmed email accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Wrong account' THEN RAISE; END IF; END;
  RAISE NOTICE 'PASS T204 visitors, other accounts and unconfirmed emails cannot use the link';
END $$;
RESET ROLE;
UPDATE auth.users SET email_confirmed_at = now() WHERE id = '00000000-0000-0000-0000-00000000000b';

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
DO $$
DECLARE s text := (SELECT secret FROM t_inv WHERE k = 'b');
BEGIN
  IF public.accept_admin_invite(s) <> 'owner' THEN RAISE EXCEPTION 'FAIL T205: wrong role returned'; END IF;
  IF public.accept_admin_invite(s) <> 'owner' THEN RAISE EXCEPTION 'FAIL T205: second open by the same person failed'; END IF;
  IF (SELECT status FROM public.admin_invite_info(s)) <> 'used' THEN RAISE EXCEPTION 'FAIL T205: not marked used'; END IF;
  RAISE NOTICE 'PASS T205 the invited account joins with the invited role; opening the link again is harmless';
END $$;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$ BEGIN
  BEGIN PERFORM public.accept_admin_invite((SELECT secret FROM t_inv WHERE k = 'b')); RAISE EXCEPTION 'FAIL T206: used link accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Invite already used' THEN RAISE; END IF; END;
  RAISE NOTICE 'PASS T206 a used link cannot be used by anyone else';
END $$;
RESET ROLE;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = '00000000-0000-0000-0000-00000000000b' AND role = 'owner') THEN RAISE EXCEPTION 'FAIL T207: role not granted'; END IF;
  RAISE NOTICE 'PASS T207 the role is stored in user_roles';
END $$;

-- Withdrawn, replaced and expired links (a new invite for admin.a@example.com as admin).
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
DO $$
DECLARE s1 text; s2 text; s3 text;
BEGIN
  s1 := public.create_admin_invite('admin.a@example.com', 'admin');
  s2 := public.create_admin_invite('admin.a@example.com', 'admin');
  IF (SELECT status FROM public.admin_invite_info(s1)) <> 'withdrawn' THEN RAISE EXCEPTION 'FAIL T208: older link still open'; END IF;
  PERFORM public.revoke_admin_invite((SELECT id FROM public.admin_invites_open() WHERE email = 'admin.a@example.com'));
  IF (SELECT status FROM public.admin_invite_info(s2)) <> 'withdrawn' THEN RAISE EXCEPTION 'FAIL T208: revoke failed'; END IF;
  s3 := public.create_admin_invite('admin.a@example.com', 'admin');
  INSERT INTO t_inv VALUES ('w', s2), ('e', s3);
  RAISE NOTICE 'PASS T208 a new link replaces the old one; links can be withdrawn';
END $$;
RESET ROLE;
UPDATE public.admin_invites SET created_at = now() - interval '8 days', expires_at = now() - interval '1 day'
WHERE token_hash = private.espr_invite_hash((SELECT secret FROM t_inv WHERE k = 'e'));
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$ BEGIN
  BEGIN PERFORM public.accept_admin_invite((SELECT secret FROM t_inv WHERE k = 'w')); RAISE EXCEPTION 'FAIL T209: withdrawn link accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Invite withdrawn' THEN RAISE; END IF; END;
  BEGIN PERFORM public.accept_admin_invite((SELECT secret FROM t_inv WHERE k = 'e')); RAISE EXCEPTION 'FAIL T209: expired link accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Invite expired' THEN RAISE; END IF; END;
  IF (SELECT status FROM public.admin_invite_info((SELECT secret FROM t_inv WHERE k = 'e'))) <> 'expired' THEN RAISE EXCEPTION 'FAIL T209: status not expired'; END IF;
  RAISE NOTICE 'PASS T209 withdrawn and expired links cannot be used';
END $$;
RESET ROLE;

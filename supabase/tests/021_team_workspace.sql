-- Assertions for 20261220120000_team_workspace. After 020: ...0c and ...0b super admins, ...0a admin.
SET ROLE anon;
DO $$ BEGIN
  BEGIN PERFORM * FROM public.admin_team_history(); RAISE EXCEPTION 'FAIL T210: visitor read team history';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM 1 FROM public.audit_events; RAISE EXCEPTION 'FAIL T210: visitor read audit table';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  RAISE NOTICE 'PASS T210 visitors cannot read history';
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$ BEGIN
  BEGIN PERFORM * FROM public.admin_team_history(); RAISE EXCEPTION 'FAIL T211: admin read team history';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Unauthorized' THEN RAISE; END IF; END;
  BEGIN PERFORM 1 FROM public.audit_events; RAISE EXCEPTION 'FAIL T211: admin read audit table';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN INSERT INTO public.audit_events (action) VALUES ('team.removed'); RAISE EXCEPTION 'FAIL T211: admin wrote history';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM private.espr_audit('team.removed', NULL, 'x@example.com', NULL, NULL); RAISE EXCEPTION 'FAIL T211: admin called the writer';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  RAISE NOTICE 'PASS T211 only super admins read history; nobody writes it directly';
END $$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
DO $$
DECLARE b uuid := '00000000-0000-0000-0000-00000000000b';
BEGIN
  IF (SELECT full_name FROM public.admin_team() WHERE email = 'admin.a@example.com') <> 'Test Admin' THEN RAISE EXCEPTION 'FAIL T212: name missing'; END IF;
  RAISE NOTICE 'PASS T212 the team list includes names';
  IF NOT EXISTS (SELECT 1 FROM public.admin_team_history() WHERE action = 'team.role_set' AND subject_user_id = b AND role = 'owner' AND previous_role = 'admin' AND actor_email = 'owner.c@example.com')
     OR NOT EXISTS (SELECT 1 FROM public.admin_team_history() WHERE action = 'team.removed' AND subject_user_id = b)
     OR NOT EXISTS (SELECT 1 FROM public.admin_team_history() WHERE action = 'team.invite_created' AND subject_email = 'person.b@example.com' AND role = 'owner')
     OR NOT EXISTS (SELECT 1 FROM public.admin_team_history() WHERE action = 'team.invite_withdrawn' AND subject_email = 'admin.a@example.com')
     OR NOT EXISTS (SELECT 1 FROM public.admin_team_history() WHERE action = 'team.invite_accepted' AND subject_user_id = b AND actor_email = 'person.b@example.com' AND role = 'owner')
  THEN RAISE EXCEPTION 'FAIL T213: history incomplete'; END IF;
  IF EXISTS (SELECT 1 FROM public.admin_team_history(b, 100) WHERE coalesce(subject_user_id, b) <> b) THEN RAISE EXCEPTION 'FAIL T213: history for one person leaked others'; END IF;
  IF (SELECT count(*) FROM public.admin_team_history(NULL, 2)) <> 2 THEN RAISE EXCEPTION 'FAIL T213: limit ignored'; END IF;
  RAISE NOTICE 'PASS T213 role changes, removals and invites are recorded with actor, time and subject';
END $$;

DO $$
DECLARE n bigint := (SELECT count(*) FROM public.admin_team_history(NULL, 100));
BEGIN
  PERFORM public.set_admin_role('admin.a@example.com', 'admin');
  IF (SELECT count(*) FROM public.admin_team_history(NULL, 100)) <> n THEN RAISE EXCEPTION 'FAIL T214: unchanged role was recorded'; END IF;
  PERFORM public.set_admin_role('admin.a@example.com', 'owner');
  IF (SELECT count(*) FROM public.admin_team_history(NULL, 100)) <> n + 1 THEN RAISE EXCEPTION 'FAIL T214: change not recorded'; END IF;
  PERFORM public.set_admin_role('admin.a@example.com', 'admin');
  RAISE NOTICE 'PASS T214 only real changes are recorded';
END $$;
RESET ROLE;

DO $$ BEGIN
  BEGIN UPDATE public.audit_events SET actor_email = 'x'; RAISE EXCEPTION 'FAIL T215: history updated';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'History cannot be changed' THEN RAISE; END IF; END;
  BEGIN DELETE FROM public.audit_events; RAISE EXCEPTION 'FAIL T215: history deleted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'History cannot be changed' THEN RAISE; END IF; END;
  BEGIN TRUNCATE public.audit_events; RAISE EXCEPTION 'FAIL T215: history truncated';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'History cannot be changed' THEN RAISE; END IF; END;
  RAISE NOTICE 'PASS T215 history is append-only';
END $$;

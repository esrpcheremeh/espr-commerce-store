-- Assertions for 20261206120100_restrict_rls_auto_enable_execute.
DO $$ BEGIN
  IF has_function_privilege('anon', 'public.rls_auto_enable()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.rls_auto_enable()', 'EXECUTE')
     OR has_function_privilege('service_role', 'public.rls_auto_enable()', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL T10: rls_auto_enable still executable by API roles';
  END IF;
  RAISE NOTICE 'PASS T10 rls_auto_enable not executable by anon/authenticated/service_role';
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'espr_test_builder') THEN CREATE ROLE espr_test_builder NOLOGIN; END IF;
END $$;
GRANT CREATE ON SCHEMA public TO espr_test_builder;
SET ROLE espr_test_builder;
CREATE TABLE public.espr_test_probe (id int);
RESET ROLE;
DO $$ BEGIN
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.espr_test_probe'::regclass) THEN
    RAISE EXCEPTION 'FAIL T11: automatic RLS no longer applied after revoke';
  END IF;
  RAISE NOTICE 'PASS T11 automatic RLS still enabled on tables created by a non-superuser';
END $$;
DROP TABLE public.espr_test_probe;
REVOKE CREATE ON SCHEMA public FROM espr_test_builder;

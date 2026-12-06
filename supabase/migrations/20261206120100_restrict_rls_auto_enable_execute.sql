-- APPROVED by owner 2026-12-06; applied to production from a cloud session.
-- Restrict EXECUTE on public.rls_auto_enable() (advisor: anon/authenticated_security_definer_function_executable).
--
-- Dependencies (verified 2026-12-06): the only dependent object is event trigger `ensure_rls`
-- (ddl_command_end; CREATE TABLE / CREATE TABLE AS / SELECT INTO). The function returns
-- `event_trigger`, so PostgreSQL refuses direct calls ("trigger functions can only be called as
-- triggers"); EXECUTE is not checked when the event trigger fires. Revoking therefore removes the
-- advisor exposure and the PostgREST RPC surface without changing automatic RLS enforcement.
-- The function and event trigger are left in place and unchanged.

REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated, service_role;

-- Rollback (forward fix), only if a platform component is shown to need it:
-- GRANT EXECUTE ON FUNCTION public.rls_auto_enable() TO service_role;

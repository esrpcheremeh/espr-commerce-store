-- APPROVED by owner 2026-12-06; applied to production from a cloud session.
-- Secure invocation path for private.espr_adjust_inventory without a service_role grant.
--
-- Design:
--  * Callers are signed-in staff using their own Supabase session (user JWT), from a server action
--    or route handler. The secret/service key is never used for this operation, so auth.uid()
--    is the real actor and no impersonation parameter exists.
--  * The private function stays SECURITY DEFINER (owner-approved exception): it is the only code
--    allowed to write stock and the movement ledger, and it already enforces
--      - authentication (auth.uid() not null) and owner/admin role from server-controlled user_roles,
--      - input validation, allowed manual movement types (restock, damage, adjustment),
--      - atomicity (single transaction, SELECT ... FOR UPDATE on the variant),
--      - idempotency (advisory lock on the key + unique idempotency_key; replay returns the same
--        movement, conflicting reuse raises),
--      - auditability (performed_by = auth.uid(), reason required, append-only movement row).
--  * `private` is not exposed by the Data API, so a SECURITY INVOKER wrapper in `public` is the
--    only RPC entry point. It adds no privileges of its own.
--  * anon gets nothing; authenticated customers can call it but are rejected inside by the role check.

GRANT EXECUTE ON FUNCTION private.espr_adjust_inventory(uuid, text, integer, text, text) TO authenticated;

CREATE FUNCTION public.adjust_inventory(
    p_variant_id uuid,
    p_movement_type text,
    p_quantity_delta integer,
    p_idempotency_key text,
    p_reason text
)
RETURNS uuid
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
    SELECT private.espr_adjust_inventory(p_variant_id, p_movement_type, p_quantity_delta, p_idempotency_key, p_reason);
$$;

REVOKE ALL ON FUNCTION public.adjust_inventory(uuid, text, integer, text, text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.adjust_inventory(uuid, text, integer, text, text) TO authenticated;

-- Rollback (forward fix):
-- DROP FUNCTION public.adjust_inventory(uuid, text, integer, text, text);
-- REVOKE EXECUTE ON FUNCTION private.espr_adjust_inventory(uuid, text, integer, text, text) FROM authenticated;

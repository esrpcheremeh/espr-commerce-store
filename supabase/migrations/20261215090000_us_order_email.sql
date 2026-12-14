-- US checkout: the customer's email address in the order's delivery address
-- (HUG_CHOICE_DESIGN_CONSTITUTION.md, section 7; owner 2026-12-14 "do as per constitution").
-- No new table or column: orders.delivery_address already holds the recipient's contact details
-- (name, phone) under the same RLS (the customer and the store's staff only). Email is optional in
-- the database so existing callers keep working; the checkout requires it. Stored lowercased.
CREATE OR REPLACE FUNCTION private.espr_us_address(p jsonb)
RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path = ''
AS $$
DECLARE
    v jsonb;
    v_states text[] := ARRAY['AL','AK','AZ','AR','CA','CO','CT','DE','DC','FL','GA','HI','ID','IL','IN','IA','KS','KY',
        'LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI',
        'SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'];
BEGIN
    IF jsonb_typeof(p) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Invalid address'; END IF;
    v := jsonb_strip_nulls(jsonb_build_object(
        'country', 'US',
        'recipient_name', btrim(p->>'recipient_name'),
        'phone', btrim(p->>'phone'),
        'email', NULLIF(lower(btrim(p->>'email')), ''),
        'address_line', btrim(p->>'address_line'),
        'address_line2', NULLIF(btrim(p->>'address_line2'), ''),
        'city', btrim(p->>'city'),
        'place', btrim(p->>'city'),
        'region', upper(btrim(p->>'region')),
        'postal_code', btrim(p->>'postal_code')
    ));
    IF length(coalesce(v->>'recipient_name','')) NOT BETWEEN 2 AND 80
       OR coalesce(v->>'phone','') !~ '^\+1[2-9][0-9]{2}[2-9][0-9]{6}$'
       OR (v ? 'email' AND (length(v->>'email') > 254 OR (v->>'email') !~ '^[^@[:space:]]+@[^@[:space:]]+\.[a-z]{2,}$'))
       OR length(coalesce(v->>'address_line','')) NOT BETWEEN 3 AND 200
       OR length(coalesce(v->>'address_line2','')) > 60
       OR length(coalesce(v->>'city','')) NOT BETWEEN 2 AND 60
       OR NOT (coalesce(v->>'region','') = ANY (v_states))
       OR coalesce(v->>'postal_code','') !~ '^[0-9]{5}(-[0-9]{4})?$' THEN
        RAISE EXCEPTION 'Invalid address';
    END IF;
    RETURN v;
END;
$$;
REVOKE ALL ON FUNCTION private.espr_us_address(jsonb) FROM PUBLIC, anon, authenticated, service_role;

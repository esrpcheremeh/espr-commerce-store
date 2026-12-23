-- Product import (owner-approved 2026-12-23, "approved all"): where a product's details and pictures came from,
-- and who confirmed the right to use an imported picture.
--
-- products.source_url: the page the admin imported from (shown to admins; harmless if read publicly).
-- product_images.source_url / rights_confirmed_at / rights_confirmed_by: written once when an imported picture is
-- copied into our storage. An imported picture cannot be saved without the confirmation (CHECK), the confirmer is
-- always the signed-in admin (restrictive policy), and nobody can change the record afterwards (INSERT-only grants).
-- The rights columns are not readable through the API: anon and authenticated read only the display columns.

ALTER TABLE public.products
    ADD COLUMN source_url text CHECK (source_url ~ '^https?://' AND length(source_url) <= 2048);
GRANT INSERT (source_url), UPDATE (source_url) ON public.products TO authenticated;

ALTER TABLE public.product_images
    ADD COLUMN source_url text CHECK (source_url ~ '^https?://' AND length(source_url) <= 2048),
    ADD COLUMN rights_confirmed_at timestamptz,
    ADD COLUMN rights_confirmed_by uuid,
    ADD CONSTRAINT product_images_import_rights CHECK (
        source_url IS NULL OR (rights_confirmed_at IS NOT NULL AND rights_confirmed_by IS NOT NULL)
    );

COMMENT ON COLUMN public.product_images.source_url IS 'Original address of an imported picture (the file itself is in our storage).';
COMMENT ON COLUMN public.product_images.rights_confirmed_by IS 'Admin who confirmed the right to use the imported picture.';

GRANT INSERT (source_url, rights_confirmed_at, rights_confirmed_by) ON public.product_images TO authenticated;

CREATE POLICY espr_admin_insert_rights_self ON public.product_images AS RESTRICTIVE FOR INSERT TO authenticated
    WITH CHECK (rights_confirmed_by IS NULL OR rights_confirmed_by = (SELECT auth.uid()));

-- Display columns only for the API roles (the rights record stays out of public reads).
REVOKE SELECT ON public.product_images FROM anon, authenticated;
GRANT SELECT (id, product_id, storage_path, alt_text, sort_order, is_primary, created_at, source_url) ON public.product_images TO anon, authenticated;

-- Product imagery is mandatory before publication (owner 2026-12-11: "Keep products without verified
-- images unpublished until suitable images are available"; DESIGN_SYSTEM.md "Product imagery").
--
-- * New products start as drafts (the column default was 'active').
-- * A product can only become active when it has at least one row in product_images.
-- * A published product cannot lose its last photo.
-- Existing published products are not changed by this migration; unpublishing those without photos
-- is a separate data step that needs the owner's approval. No table or column is added.

ALTER TABLE public.products ALTER COLUMN status SET DEFAULT 'draft';

CREATE FUNCTION private.espr_require_product_photo()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
BEGIN
    IF NEW.status = 'active' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'active')
       AND NOT EXISTS (SELECT 1 FROM public.product_images i WHERE i.product_id = NEW.id) THEN
        RAISE EXCEPTION 'A product needs a photo before it is published' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

-- Checked at commit, so deleting a product together with its photos (e.g. remove_starter_data) works.
CREATE FUNCTION private.espr_keep_product_photo()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM public.products p WHERE p.id = OLD.product_id AND p.status = 'active')
       AND NOT EXISTS (SELECT 1 FROM public.product_images i WHERE i.product_id = OLD.product_id) THEN
        RAISE EXCEPTION 'A published product must keep at least one photo' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION private.espr_require_product_photo() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION private.espr_keep_product_photo() FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER espr_products_require_photo
    BEFORE INSERT OR UPDATE OF status ON public.products
    FOR EACH ROW EXECUTE FUNCTION private.espr_require_product_photo();
CREATE CONSTRAINT TRIGGER espr_product_images_keep_one
    AFTER DELETE ON public.product_images
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION private.espr_keep_product_photo();

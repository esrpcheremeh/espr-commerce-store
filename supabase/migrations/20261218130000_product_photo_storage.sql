-- Product photo uploads (owner approval 2026-12-18: "I approve all others also").
-- One public Supabase Storage bucket for product photos: anyone can view a photo by its URL (as on
-- any store), only owner/admin accounts can upload, replace or delete. JPEG, PNG or WebP, 5 MB max.
-- The app stores each photo's public URL in product_images.storage_path (existing column and policies).

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('product-photos', 'product-photos', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY espr_product_photos_admin_insert ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'product-photos' AND (SELECT private.espr_is_admin()));
CREATE POLICY espr_product_photos_admin_update ON storage.objects FOR UPDATE TO authenticated
    USING (bucket_id = 'product-photos' AND (SELECT private.espr_is_admin()))
    WITH CHECK (bucket_id = 'product-photos' AND (SELECT private.espr_is_admin()));
CREATE POLICY espr_product_photos_admin_delete ON storage.objects FOR DELETE TO authenticated
    USING (bucket_id = 'product-photos' AND (SELECT private.espr_is_admin()));
-- Staff need to read object rows to replace or delete them; public viewing uses the bucket's public URL.
CREATE POLICY espr_product_photos_admin_read ON storage.objects FOR SELECT TO authenticated
    USING (bucket_id = 'product-photos' AND (SELECT private.espr_is_admin()));

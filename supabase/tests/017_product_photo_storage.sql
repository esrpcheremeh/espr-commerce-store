-- Assertions for 20261218130000_product_photo_storage. Users: ...0a admin, ...0b customer.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'product-photos' AND public AND file_size_limit = 5242880
                 AND allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp']) THEN RAISE EXCEPTION 'FAIL T170: bucket settings'; END IF;
  RAISE NOTICE 'PASS T170 public product-photos bucket, 5 MB, JPEG/PNG/WebP';
END $$;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
DO $$ BEGIN
  BEGIN INSERT INTO storage.objects (bucket_id, name) VALUES ('product-photos', 'x/customer.jpg'); RAISE EXCEPTION 'FAIL T171: customer uploaded';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  IF (SELECT count(*) FROM storage.objects) <> 0 THEN RAISE EXCEPTION 'FAIL T171: customer sees objects'; END IF;
  RAISE NOTICE 'PASS T171 customers cannot upload product photos';
END $$;
RESET ROLE;
SET ROLE anon;
DO $$ BEGIN
  BEGIN INSERT INTO storage.objects (bucket_id, name) VALUES ('product-photos', 'x/anon.jpg'); RAISE EXCEPTION 'FAIL T171: visitor uploaded';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T171 visitors cannot upload product photos'; END;
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$ BEGIN
  INSERT INTO storage.objects (bucket_id, name) VALUES ('product-photos', 'p1/a.jpg');
  UPDATE storage.objects SET name = 'p1/b.jpg' WHERE name = 'p1/a.jpg';
  IF NOT FOUND THEN RAISE EXCEPTION 'FAIL T172: admin could not update'; END IF;
  DELETE FROM storage.objects WHERE name = 'p1/b.jpg';
  IF NOT FOUND THEN RAISE EXCEPTION 'FAIL T172: admin could not delete'; END IF;
  RAISE NOTICE 'PASS T172 admins upload, replace and delete product photos';
END $$;
RESET ROLE;

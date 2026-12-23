-- Assertions for 20261223160000_product_import_sources.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
DO $$
DECLARE pid uuid := (SELECT product_id FROM public.product_variants WHERE id = '30000000-0000-0000-0000-0000000000a3');
BEGIN
  UPDATE public.products SET source_url = 'https://maker.example/p/1' WHERE id = pid;
  INSERT INTO public.product_images(product_id, storage_path, sort_order, source_url, rights_confirmed_at, rights_confirmed_by)
    VALUES (pid, 'https://store.example/storage/v1/object/public/product-photos/x.webp', 9, 'https://maker.example/i/1.jpg', now(), '00000000-0000-0000-0000-00000000000a');
  BEGIN
    INSERT INTO public.product_images(product_id, storage_path, sort_order, source_url) VALUES (pid, 'https://s.example/y.webp', 10, 'https://maker.example/i/2.jpg');
    RAISE EXCEPTION 'FAIL T260: imported picture saved without rights confirmation';
  EXCEPTION WHEN check_violation THEN NULL; END;
  BEGIN
    INSERT INTO public.product_images(product_id, storage_path, sort_order, source_url, rights_confirmed_at, rights_confirmed_by)
      VALUES (pid, 'https://s.example/z.webp', 11, 'https://maker.example/i/3.jpg', now(), '00000000-0000-0000-0000-0000000000d1');
    RAISE EXCEPTION 'FAIL T260: rights confirmed in another person''s name';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  RAISE NOTICE 'PASS T260 imported pictures need the signed-in admin''s rights confirmation';

  BEGIN
    UPDATE public.product_images SET source_url = 'https://other.example/a.jpg' WHERE source_url IS NOT NULL;
    RAISE EXCEPTION 'FAIL T261: picture source changed';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    PERFORM rights_confirmed_by FROM public.product_images LIMIT 1;
    RAISE EXCEPTION 'FAIL T261: rights record readable through the API';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  IF (SELECT count(*) FROM public.product_images WHERE source_url = 'https://maker.example/i/1.jpg') <> 1 THEN RAISE EXCEPTION 'FAIL T261: source not readable'; END IF;
  RAISE NOTICE 'PASS T261 provenance is write-once and the rights record stays private';
END $$;

SET ROLE anon;
DO $$ BEGIN
  BEGIN PERFORM rights_confirmed_at FROM public.product_images LIMIT 1; RAISE EXCEPTION 'FAIL T262: visitors read the rights record';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  PERFORM id, storage_path, alt_text, is_primary, sort_order FROM public.product_images LIMIT 1;
  RAISE NOTICE 'PASS T262 visitors still read display columns only';
END $$;
RESET ROLE;

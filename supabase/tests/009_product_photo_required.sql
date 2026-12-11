-- Assertions for 20261211130000_product_photo_required.
DO $$
DECLARE prod uuid := gen_random_uuid(); img1 uuid := gen_random_uuid(); img2 uuid := gen_random_uuid();
BEGIN
  INSERT INTO public.products(id, category_id, name, slug) VALUES (prod, '10000000-0000-0000-0000-000000000001', 'T80 product', 't80-product');
  IF (SELECT status FROM public.products WHERE id = prod) <> 'draft' THEN RAISE EXCEPTION 'FAIL T80: new products are not drafts'; END IF;
  RAISE NOTICE 'PASS T80 new products start as drafts';

  BEGIN UPDATE public.products SET status = 'active' WHERE id = prod; RAISE EXCEPTION 'FAIL T81: published without a photo';
  EXCEPTION WHEN check_violation THEN RAISE NOTICE 'PASS T81 a product without a photo cannot be published'; END;
  BEGIN INSERT INTO public.products(category_id, name, slug, status) VALUES ('10000000-0000-0000-0000-000000000001', 'T81b', 't81b', 'active'); RAISE EXCEPTION 'FAIL T81: inserted active without a photo';
  EXCEPTION WHEN check_violation THEN NULL; END;

  INSERT INTO public.product_images(id, product_id, storage_path, is_primary) VALUES (img1, prod, 'https://example.test/t80-1.webp', true);
  UPDATE public.products SET status = 'active' WHERE id = prod;
  RAISE NOTICE 'PASS T82 a product with a photo can be published';

  BEGIN DELETE FROM public.product_images WHERE id = img1; SET CONSTRAINTS ALL IMMEDIATE; RAISE EXCEPTION 'FAIL T83: last photo removed from a published product';
  EXCEPTION WHEN check_violation THEN NULL; END;
  SET CONSTRAINTS ALL DEFERRED;
  INSERT INTO public.product_images(id, product_id, storage_path, sort_order) VALUES (img2, prod, 'https://example.test/t80-2.webp', 1);
  DELETE FROM public.product_images WHERE id = img1;
  SET CONSTRAINTS ALL IMMEDIATE; SET CONSTRAINTS ALL DEFERRED;
  RAISE NOTICE 'PASS T83 a published product keeps at least one photo; extra photos can be removed';

  UPDATE public.products SET name = 'T80 renamed' WHERE id = prod;
  UPDATE public.products SET status = 'draft' WHERE id = prod;
  DELETE FROM public.product_images WHERE id = img2;
  DELETE FROM public.products WHERE id = prod;
  SET CONSTRAINTS ALL IMMEDIATE;
  RAISE NOTICE 'PASS T84 edits, unpublishing, photo removal on drafts and deletion still work';
END $$;

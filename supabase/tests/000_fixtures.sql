-- Synthetic fixtures for isolated validation only. Never run against a Supabase project.
INSERT INTO auth.users(id, raw_user_meta_data) VALUES
 ('00000000-0000-0000-0000-00000000000a', '{"full_name":"Test Admin"}'),
 ('00000000-0000-0000-0000-00000000000b', '{"full_name":"Test Customer B"}'),
 ('00000000-0000-0000-0000-00000000000c', '{"full_name":"Test Customer C"}');
INSERT INTO public.user_roles(user_id, role) VALUES ('00000000-0000-0000-0000-00000000000a', 'admin');
INSERT INTO public.categories(id, name, slug, is_active) VALUES ('10000000-0000-0000-0000-000000000001', 'Cat', 'cat', true);
INSERT INTO public.products(id, category_id, name, slug, status) VALUES
 ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Live', 'live', 'draft'),
 ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'Draft', 'draft', 'draft');
-- Published products need a photo first (20261211130000).
INSERT INTO public.product_images(product_id, storage_path, is_primary) VALUES ('20000000-0000-0000-0000-000000000001', 'https://example.test/live.webp', true);
UPDATE public.products SET status = 'active' WHERE id = '20000000-0000-0000-0000-000000000001';
INSERT INTO public.product_variants(id, product_id, sku, price_pesewas, stock_quantity, is_active) VALUES
 ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'SKU1', 1000, 5, true);
INSERT INTO public.orders(user_id, checkout_key, subtotal_pesewas, delivery_address) VALUES
 ('00000000-0000-0000-0000-00000000000b', 'ck-b', 1000, '{}');

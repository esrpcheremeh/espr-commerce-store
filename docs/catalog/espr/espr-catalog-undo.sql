-- Undo the ESPR catalogue load: hide ESPR, restore the previous US catalogue. One transaction.
-- ESPR rows are archived, not deleted, so any orders that reference them stay intact.
BEGIN;
UPDATE public.products SET status = 'archived', updated_at = now() WHERE brand = 'ESPR';
UPDATE public.categories SET is_active = false WHERE slug IN ('espr-tvs','espr-audio','espr-tv-accessories','espr-charging');
UPDATE public.categories SET is_active = true WHERE slug IN ('auto-accessories','womens-fashion','kids-fashion','water-bottles','activewear');
UPDATE public.products p SET status = 'active', updated_at = now() FROM public.categories c WHERE p.category_id = c.id AND c.slug IN ('auto-accessories','womens-fashion','kids-fashion','water-bottles','activewear') AND p.status = 'archived' AND NOT p.is_starter;
COMMIT;

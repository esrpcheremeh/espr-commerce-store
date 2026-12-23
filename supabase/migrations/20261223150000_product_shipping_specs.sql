-- Product editor revamp (owner-approved 2026-12-23): key features, specifications and shipping size on products.
-- Public product information (shoppers may read it, like name and description); writes stay admin-only through
-- the existing RLS policies and column-level grants. Units are metric integers; the editor shows pounds/ounces
-- and inches for the US market. No values are invented: every column is empty until an admin fills it.
ALTER TABLE public.products
    ADD COLUMN key_features text[] NOT NULL DEFAULT '{}'
        CHECK (cardinality(key_features) <= 8 AND length(array_to_string(key_features, '|')) <= 1200),
    ADD COLUMN specifications jsonb NOT NULL DEFAULT '[]'
        CHECK (jsonb_typeof(specifications) = 'array' AND jsonb_array_length(specifications) <= 30 AND pg_column_size(specifications) <= 8000),
    ADD COLUMN weight_grams integer CHECK (weight_grams > 0 AND weight_grams <= 150000),
    ADD COLUMN package_length_mm integer CHECK (package_length_mm > 0 AND package_length_mm <= 3000),
    ADD COLUMN package_width_mm integer CHECK (package_width_mm > 0 AND package_width_mm <= 3000),
    ADD COLUMN package_height_mm integer CHECK (package_height_mm > 0 AND package_height_mm <= 3000);

COMMENT ON COLUMN public.products.key_features IS 'Up to 8 short selling points shown on the product page.';
COMMENT ON COLUMN public.products.specifications IS 'Ordered [{"name": text, "value": text}] pairs shown as the specification table.';
COMMENT ON COLUMN public.products.weight_grams IS 'Shipping weight of one packed unit, grams.';

GRANT INSERT (key_features, specifications, weight_grams, package_length_mm, package_width_mm, package_height_mm) ON public.products TO authenticated;
GRANT UPDATE (key_features, specifications, weight_grams, package_length_mm, package_width_mm, package_height_mm) ON public.products TO authenticated;

-- Assertions for 20261211120000_us_test_mode_checkout.
-- USD fixtures: a 55" and a 65" TV in the ESPR TVs category, and a $12.99 small item.
INSERT INTO public.categories(id, name, slug, is_active) VALUES ('10000000-0000-0000-0000-0000000000a1', 'ESPR TVs', 'espr-tvs', true);
INSERT INTO public.products(id, category_id, name, slug, status) VALUES
 ('20000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-0000000000a1', 'US TV', 'us-tv', 'draft'),
 ('20000000-0000-0000-0000-0000000000a2', '10000000-0000-0000-0000-000000000001', 'US Cable', 'us-cable', 'draft');
-- Photo first, then publish (works with or without the photo-required rule).
INSERT INTO public.product_images(product_id, storage_path, is_primary) VALUES
 ('20000000-0000-0000-0000-0000000000a1', 'https://example.test/us-tv.webp', true),
 ('20000000-0000-0000-0000-0000000000a2', 'https://example.test/us-cable.webp', true);
UPDATE public.products SET status = 'active' WHERE id IN ('20000000-0000-0000-0000-0000000000a1', '20000000-0000-0000-0000-0000000000a2');
INSERT INTO public.product_variants(id, product_id, sku, name, price_pesewas, currency, stock_quantity, is_active, attributes) VALUES
 ('30000000-0000-0000-0000-0000000000a1', '20000000-0000-0000-0000-0000000000a1', 'US-TV-55', '55"', 29999, 'USD', 5, true, '{"Screen size":"55\""}'),
 ('30000000-0000-0000-0000-0000000000a2', '20000000-0000-0000-0000-0000000000a1', 'US-TV-65', '65"', 42999, 'USD', 5, true, '{"Screen size":"65\""}'),
 ('30000000-0000-0000-0000-0000000000a3', '20000000-0000-0000-0000-0000000000a2', 'US-CABLE', '6 ft', 1299, 'USD', 5, true, '{}');
UPDATE public.product_variants SET stock_quantity = 5 WHERE sku = 'SKU1';

SET ROLE anon;
DO $$ BEGIN
  BEGIN PERFORM public.quote_order('[]', '{}'); RAISE EXCEPTION 'FAIL T70: anon quoted';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T70 quotes need a session (guest or signed in)'; END;
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
DO $$
DECLARE
  addr jsonb := '{"country":"US","recipient_name":"Jane Doe","phone":"+12125550123","address_line":"350 5th Ave","address_line2":"Apt 4B","city":"New York","region":"ny","postal_code":"10118","extra":"ignored"}';
  tv55 jsonb := '{"variant_id":"30000000-0000-0000-0000-0000000000a1","quantity":1}';
  tv65 jsonb := '{"variant_id":"30000000-0000-0000-0000-0000000000a2","quantity":1}';
  cable jsonb := '{"variant_id":"30000000-0000-0000-0000-0000000000a3","quantity":1}';
  q jsonb; v_id uuid; o record;
BEGIN
  -- 55" TV + $12.99 cable to New York City: 29999 + 1299 = 31298; shipping 2999 (zone 1 parcel) + 599 (small under $35);
  -- tax 8.875% of 34896 = 3097.02 -> 3097; total 37993.
  q := public.quote_order(jsonb_build_array(tv55, cable), addr);
  IF (q->>'subtotal')::bigint <> 31298 OR (q->>'shipping')::bigint <> 3598 OR (q->>'tax')::bigint <> 3097 OR (q->>'total')::bigint <> 37993 OR q->>'currency' <> 'USD' THEN
    RAISE EXCEPTION 'FAIL T71: quote %', q; END IF;
  RAISE NOTICE 'PASS T71 quote: TV zone shipping, small-item flat rate, New York City tax on items and shipping';

  q := public.quote_order(jsonb_build_array(tv65, cable, cable, cable), addr || '{"region":"CA","postal_code":"94103"}');
  IF (q->>'shipping')::bigint <> 14999 OR (q->>'tax')::bigint <> 0 THEN RAISE EXCEPTION 'FAIL T72: quote %', q; END IF;
  RAISE NOTICE 'PASS T72 larger TVs ship by freight; small items free at $35+; no tax outside New York';

  q := public.quote_order(jsonb_build_array(cable), addr || '{"region":"AK","postal_code":"99501"}');
  IF (q->>'shipping')::bigint <> 599 THEN RAISE EXCEPTION 'FAIL T73: quote %', q; END IF;
  BEGIN PERFORM public.quote_order(jsonb_build_array(tv55), addr || '{"region":"HI","postal_code":"96813"}'); RAISE EXCEPTION 'FAIL T73: TV quoted to Hawaii';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'TVs do not ship to this state' THEN RAISE; END IF; END;
  RAISE NOTICE 'PASS T73 small items ship to Alaska; TVs do not ship to Hawaii';

  v_id := public.place_order('k-us-000001', jsonb_build_array(tv55, cable), addr, 'card');
  SELECT * INTO o FROM public.orders WHERE id = v_id;
  IF o.currency <> 'USD' OR o.subtotal_pesewas <> 31298 OR o.delivery_fee_pesewas <> 3598 OR o.tax_pesewas <> 3097 OR o.total_pesewas <> 37993 OR NOT o.is_simulated THEN
    RAISE EXCEPTION 'FAIL T74: order %', row_to_json(o); END IF;
  IF o.delivery_address ? 'extra' OR o.delivery_address->>'region' <> 'NY' OR o.delivery_address->>'country' <> 'US' THEN RAISE EXCEPTION 'FAIL T74: address %', o.delivery_address; END IF;
  IF (SELECT count(*) FROM public.payment_transactions WHERE order_id = v_id AND provider = 'simulated' AND status = 'succeeded' AND currency = 'USD' AND amount_pesewas = 37993) <> 1 THEN
    RAISE EXCEPTION 'FAIL T74: payment not recorded in USD'; END IF;
  IF (SELECT stock_quantity FROM public.product_variants WHERE id = '30000000-0000-0000-0000-0000000000a1') <> 4 THEN RAISE EXCEPTION 'FAIL T74: stock not deducted'; END IF;
  RAISE NOTICE 'PASS T74 US order in USD with shipping, tax, simulated card payment and stock deducted';

  PERFORM public.cancel_my_order(v_id);
  IF (SELECT count(*) FROM public.payment_transactions WHERE order_id = v_id AND transaction_type = 'refund' AND currency = 'USD' AND amount_pesewas = 37993) <> 1 THEN
    RAISE EXCEPTION 'FAIL T75: refund not recorded in USD'; END IF;
  IF (SELECT stock_quantity FROM public.product_variants WHERE id = '30000000-0000-0000-0000-0000000000a1') <> 5 THEN RAISE EXCEPTION 'FAIL T75: stock not restored'; END IF;
  RAISE NOTICE 'PASS T75 cancelling a US order refunds in USD and restores stock';

  BEGIN PERFORM public.place_order('k-us-000002', jsonb_build_array(cable), addr, 'cod'); RAISE EXCEPTION 'FAIL T76: pay on delivery accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Invalid payment method' THEN RAISE; END IF; END;
  BEGIN PERFORM public.place_order('k-us-000003', jsonb_build_array(cable), addr || '{"phone":"+233241234567"}', 'card'); RAISE EXCEPTION 'FAIL T76: Ghana phone accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Invalid address' THEN RAISE; END IF; END;
  BEGIN PERFORM public.place_order('k-us-000004', jsonb_build_array(cable), addr || '{"postal_code":"1011"}', 'card'); RAISE EXCEPTION 'FAIL T76: bad ZIP accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Invalid address' THEN RAISE; END IF; END;
  BEGIN PERFORM public.place_order('k-us-000005', jsonb_build_array(tv55), addr || '{"region":"HI","postal_code":"96813"}', 'card'); RAISE EXCEPTION 'FAIL T76: TV to Hawaii';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'TVs do not ship to this state' THEN RAISE; END IF; END;
  RAISE NOTICE 'PASS T76 US checkout: card only, US phone and ZIP checked, TVs only to the contiguous states';

  BEGIN PERFORM public.place_order('k-us-000006', '[{"variant_id":"30000000-0000-0000-0000-000000000001","quantity":1}]', addr, 'card'); RAISE EXCEPTION 'FAIL T77: cedi item in a dollar order';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Item unavailable' THEN RAISE; END IF; END;
  BEGIN PERFORM public.place_order('k-gh-000007', jsonb_build_array(cable),
    '{"recipient_name":"Ama Mensah","phone":"+233241234567","place":"East Legon","city":"Accra","region":"Greater Accra","address_line":"12 Lagos Avenue"}', 'momo');
    RAISE EXCEPTION 'FAIL T77: dollar item in a cedi order';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'Item unavailable' THEN RAISE; END IF; END;
  RAISE NOTICE 'PASS T77 every order only takes items priced in its own currency';
END $$;
RESET ROLE;

DO $$ BEGIN
  IF (SELECT count(*) FROM unnest(ARRAY['AK','HI','PR']) s WHERE private.espr_us_tv_shipping(s, 32) IS NOT NULL) <> 0
     OR (SELECT count(DISTINCT s) FROM unnest(ARRAY['AL','AZ','AR','CA','CO','CT','DE','DC','FL','GA','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY']) s
         WHERE private.espr_us_tv_shipping(s, 32) IS NOT NULL) <> 49 THEN
    RAISE EXCEPTION 'FAIL T78: TV zones do not cover exactly the 48 contiguous states and DC'; END IF;
  RAISE NOTICE 'PASS T78 TV zones cover exactly the 48 contiguous states and DC';
END $$;

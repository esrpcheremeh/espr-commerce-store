-- Assertions for 20261215110000_ca_ewaste_fee_po_box (uses the USD fixtures from 008).
-- A 12" TV variant for the smallest fee band.
INSERT INTO public.product_variants(id, product_id, sku, name, price_pesewas, currency, stock_quantity, is_active, attributes) VALUES
 ('30000000-0000-0000-0000-0000000000b1', '20000000-0000-0000-0000-0000000000a1', 'US-TV-12', '12"', 9999, 'USD', 5, true, '{"Screen size":"12\""}'),
 ('30000000-0000-0000-0000-0000000000b2', '20000000-0000-0000-0000-0000000000a1', 'US-TV-32', '32"', 15999, 'USD', 5, true, '{"Screen size":"32\""}');

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
DO $$
DECLARE
  ca jsonb := '{"country":"US","recipient_name":"Jane Doe","phone":"+14155550199","address_line":"1 Market St","city":"San Francisco","region":"CA","postal_code":"94105"}';
  ny jsonb := '{"country":"US","recipient_name":"Jane Doe","phone":"+12125550123","address_line":"350 5th Ave","city":"New York","region":"NY","postal_code":"10118"}';
  tv12 jsonb := '{"variant_id":"30000000-0000-0000-0000-0000000000b1","quantity":1}';
  tv32 jsonb := '{"variant_id":"30000000-0000-0000-0000-0000000000b2","quantity":2}';
  tv65 jsonb := '{"variant_id":"30000000-0000-0000-0000-0000000000a2","quantity":1}';
  cable jsonb := '{"variant_id":"30000000-0000-0000-0000-0000000000a3","quantity":1}';
  q jsonb; v_id uuid; o record;
BEGIN
  -- California: $4 (12") + 2 x $5 (32") + $6 (65") = $20; the cable has no fee.
  q := public.quote_order(jsonb_build_array(tv12, tv32, tv65, cable), ca);
  IF (q->>'recyclingFee')::bigint <> 2000 THEN RAISE EXCEPTION 'FAIL T150: fee %', q; END IF;
  IF (q->>'total')::bigint <> (q->>'subtotal')::bigint + (q->>'shipping')::bigint + (q->>'tax')::bigint + 2000 THEN RAISE EXCEPTION 'FAIL T150: total %', q; END IF;
  RAISE NOTICE 'PASS T150 California e-waste fee by screen size ($4/$5/$6 per TV), added to the total';

  q := public.quote_order(jsonb_build_array(tv65, cable), ny);
  IF (q->>'recyclingFee')::bigint <> 0 THEN RAISE EXCEPTION 'FAIL T151: fee outside California %', q; END IF;
  q := public.quote_order(jsonb_build_array(cable), ca);
  IF (q->>'recyclingFee')::bigint <> 0 THEN RAISE EXCEPTION 'FAIL T151: fee without a TV %', q; END IF;
  RAISE NOTICE 'PASS T151 no fee outside California or without a TV';
  q := public.quote_order(jsonb_build_array(tv32, cable), ny);
  IF (q->>'tvInches')::integer <> 32 THEN RAISE EXCEPTION 'FAIL T157: largest TV %', q; END IF;
  q := public.quote_order(jsonb_build_array(cable), ny);
  IF (q->>'tvInches')::integer <> 0 THEN RAISE EXCEPTION 'FAIL T157: no TV %', q; END IF;
  RAISE NOTICE 'PASS T157 quote reports the largest TV for the delivery estimate';

  v_id := public.place_order('k-us-ca-0001', jsonb_build_array(tv32, cable), ca, 'card');
  SELECT * INTO o FROM public.orders WHERE id = v_id;
  IF o.recycling_fee_pesewas <> 1000 OR o.total_pesewas <> o.subtotal_pesewas + o.delivery_fee_pesewas + o.tax_pesewas + 1000 THEN
    RAISE EXCEPTION 'FAIL T152: order %', row_to_json(o); END IF;
  IF (SELECT amount_pesewas FROM public.payment_transactions WHERE order_id = v_id) <> o.total_pesewas THEN RAISE EXCEPTION 'FAIL T152: payment amount'; END IF;
  IF (SELECT DISTINCT recycling_fee_pesewas FROM public.v_order_receipt WHERE order_id = v_id) <> 1000 THEN RAISE EXCEPTION 'FAIL T152: receipt view'; END IF;
  RAISE NOTICE 'PASS T152 the order, its payment and the receipt view carry the fee';

  BEGIN PERFORM public.quote_order(jsonb_build_array(tv65), ny || '{"address_line":"P.O. Box 123"}'); RAISE EXCEPTION 'FAIL T153: TV quoted to a PO box';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'TVs do not ship to PO boxes' THEN RAISE; END IF; END;
  BEGIN PERFORM public.place_order('k-us-pobox-01', jsonb_build_array(tv65), ny || '{"address_line":"PO Box 9"}', 'card'); RAISE EXCEPTION 'FAIL T153: TV ordered to a PO box';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'TVs do not ship to PO boxes' THEN RAISE; END IF; END;
  q := public.quote_order(jsonb_build_array(cable), ny || '{"address_line":"PO Box 9"}');
  RAISE NOTICE 'PASS T153 TVs refused to PO boxes; small items still ship there';
END $$;
RESET ROLE;

DO $$ BEGIN
  IF private.espr_is_po_box('123 Poplar Ave') OR private.espr_is_po_box('1 Pobeda St') OR private.espr_is_po_box('350 5th Ave') THEN RAISE EXCEPTION 'FAIL T154: street flagged as PO box'; END IF;
  IF NOT (private.espr_is_po_box('PO Box 1') AND private.espr_is_po_box('p.o. box 22') AND private.espr_is_po_box('Post Office Box 3') AND private.espr_is_po_box('POB 4')) THEN
    RAISE EXCEPTION 'FAIL T154: PO box not recognised'; END IF;
  -- Existing orders keep their totals.
  IF EXISTS (SELECT 1 FROM public.orders WHERE total_pesewas <> subtotal_pesewas + delivery_fee_pesewas + tax_pesewas + recycling_fee_pesewas - discount_pesewas) THEN
    RAISE EXCEPTION 'FAIL T155: total mismatch'; END IF;
  RAISE NOTICE 'PASS T154 PO box detection; T155 totals include the fee';
END $$;

SET ROLE authenticated;
DO $$ BEGIN
  BEGIN PERFORM private.espr_us_recycling_fee('[]', 'CA'); RAISE EXCEPTION 'FAIL T156: helper callable by customers';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS T156 fee helpers stay private'; END;
END $$;
RESET ROLE;

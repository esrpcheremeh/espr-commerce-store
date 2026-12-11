# ESPR electronics catalogue (Hug Choice US, ADR 0003)

Owner, 2026-12-11: "Hide the other categories, keep only ESPR. Assume it's your system and do as per what is in market" for the product list, shipping and warranty. Everything below is a market-based default for the owner to confirm or change.

## Product list (`espr-catalog.csv`, 15 products, 29 variants)
| Category | Products | Price range |
|---|---|---|
| ESPR TVs | 4K UHD Smart TV (43, 50, 55, 65, 75 in), QLED 4K Smart TV (55, 65, 75 in), HD/Full HD Smart TV (32, 40 in) | $119.99 – $699.99 |
| ESPR Audio | 2.1 soundbar with subwoofer, compact soundbar, ANC headphones, ANC earbuds, waterproof speaker | $44.99 – $129.99 |
| ESPR TV Accessories | full-motion and tilting wall mounts, HDMI 2.1 cables, surge protector | $14.99 – $39.99 |
| ESPR Charging | 65 W GaN charger, braided USB-C cables, 10,000 mAh power bank | $12.99 – $32.99 |

- **Prices:** one national price in US dollars, in the lower half of the usual US retail range for comparable value brands (general market ranges, not a live price check), ending in .99. No "compare at" prices: a crossed-out price is only shown when the item really sold at that price.
- **Specifications are target specs** for a value private-label line. Confirm every line (panel, refresh rate, ports, smart platform, wattage, battery size) with the manufacturer before card payments go live. Do not name a licensed smart-TV platform (for example Google TV or Roku TV) until the factory confirms the licence.
- **Photos:** see "Photos" below. Use the manufacturer's photos of the actual ESPR product. Do not use stock photos of other brands' products; that would misrepresent the product.
- **Stock:** 10 per variant is a placeholder. Replace it with real warehouse quantities before payments go live.
- **SKUs:** `ESPR-US-<product>-<variant>`. The prefix is distinct from the archived Ghana starter SKUs (`ESPR-001-1` …).

## Shipping plan (market default)
- **Ships from:** a US third-party fulfilment warehouse (3PL) on the East Coast (New Jersey or Pennsylvania, close to New York), receiving container stock from the factory. Hug Choice does not hold stock at home.
- **Small items** (audio, accessories, charging): USPS, UPS or FedEx Ground, 3–5 business days. Free over $35, otherwise $5.99.
- **TV shipping is charged** (owner 2026-12-11: no free TV shipping), per TV by delivery zone from the East Coast warehouse (owner 2026-12-11), in `US_TV_SHIPPING_ZONES` (`src/config/us-policies.ts`): Northeast/Mid-Atlantic $29.99 parcel (up to 55") / $79.99 freight; Southeast/Great Lakes $39.99 / $99.99; Central/South $49.99 / $119.99; Mountain/West Coast $59.99 / $149.99.
- **TVs up to 55 inches:** UPS/FedEx Ground in double-wall boxes, 3–7 business days, signature on delivery.
- **TVs 65 inches and larger:** curbside freight (LTL) delivery with an appointment, 5–10 business days. In-home setup is not offered at launch.
- **Where:** all 48 contiguous states. TVs are not shipped to Alaska, Hawaii, PO boxes or APO/FPO addresses at launch; small items are.
- **Batteries:** the power bank, headphones, earbuds and speaker contain lithium-ion batteries. Ground shipping only; no air shipping.

## Warranty plan (market default)
- **ESPR limited warranty, 1 year parts and labor** on every ESPR product, from the delivery date, honoured by Hug Choice LLC as brand owner. Covers manufacturing defects. Does not cover accidental damage, cracked screens after delivery, misuse, commercial use or unauthorised repair.
- **Dead on arrival:** report within 48 hours with photos for a free replacement. Freight TVs: inspect at delivery and note damage on the delivery receipt.
- **Service:** email or phone support first; a prepaid return label (or freight pickup for large TVs) for repair or replacement.
- **Pre-sale disclosure:** the full warranty text must be on a public Warranty page and linked from every product page (US federal rule for products over $15).

## Returns plan (electronics, market default)
30 days from delivery (matches the current policy). Unopened items: full refund. Opened items in original packaging with all accessories: refund, with a 15% restocking fee on TVs only (waived if defective). Free return shipping for defects or our errors.

## Other obligations before payments go live
FCC authorisation records from the factory (Supplier's Declaration of Conformity; certified radio modules for Wi-Fi/Bluetooth), safety testing for power supplies and chargers, product liability insurance, importer labels, ESPR trademark search and USPTO filing, state e-waste rules (for example the California fee on screens, collected at checkout for CA addresses), sales tax per `docs/market-transition.md`. Legal review recommended for warranty and return text.

## Files
- `espr_catalog.py`: products, variants and prices. `make_espr_sql.py` writes the three files below (`python3 -I docs/catalog/espr/make_espr_sql.py`).
- `espr-catalog-load.sql`: one transaction. Hides the 5 current US categories and archives their 53 active products (nothing is deleted), adds the 4 ESPR categories, 15 products and 29 variants (brand ESPR, USD), records opening stock as `restock` movements.
- `espr-catalog-undo.sql`: one transaction. Archives ESPR products, hides ESPR categories, restores the previous US categories and products.

## Verification (2026-12-11, disposable PostgreSQL 16, never Supabase)
`scripts/validate-migrations.sh` passed (50 assertions). Then, on that database: previous US load → ESPR load (4 ESPR categories active; 15 active ESPR products, 29 variants, 29 opening movements; an existing `ESPR-001-1` starter SKU untouched) → undo (previous active product count restored exactly). Read-only check of production the same day: the 5 US categories and 53 products active, no ESPR categories or `ESPR-US-` SKUs, 0 orders. Applied to production 2026-12-11 after owner approval ("approve and apply"); post-check: 4 ESPR categories, 15 active ESPR products, 29 variants, 29 opening movements, 53 US products archived, 0 orders.

## Photos (owner 2026-12-11)
Every product needs at least one genuine photo before it is published (DESIGN_SYSTEM.md "Product imagery"; enforced by migration `20261211130000`). Audit 2026-12-11: all 15 published ESPR products have no photo. Load scripts must insert products as drafts, add `product_images` rows, then publish.

Interim illustrations (owner-approved, from the owner's renders, `public/products/illustrations/`), loaded 2026-12-11 (Smart TV art redrawn as sharp vector art the same day, `scripts/render-tv-illustration.mjs`): the three Smart TV lines, wireless noise-cancelling headphones, braided USB-C cable 2-pack, full-motion and tilting wall mounts, and HDMI 2.1 cable 2-pack.

Representative photos (owner decision 2026-12-11, Unsplash licence, unbranded, credited on the product page) loaded the same day for the products with no matching render: power bank (Zoltan Tasi), portable waterproof speaker (Phuc H.), true wireless earbuds (TheRegisti), surge protector (David Thielen; photo shows 6 outlets, listing is 8 outlets + 2 USB; cropped so the maker's name is not visible), 65W GaN charger (I'M ZION; compact black chargers with two USB-C and a USB-A port, cropped so no other brand name shows), compact soundbar (Jonas Leupe), 2.1 soundbar with subwoofer (Thom Milkovic; cropped below the TV so its maker's name is not visible). All 15 products now have an image. Replace these first when factory photos arrive.

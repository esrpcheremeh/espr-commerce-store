# Hug Choice US catalogue (loaded 2026-12-08)

`hugchoice-us-catalog.csv` lists 53 products in the five areas the owner asked for:
- Auto Accessories (14);
- Women's Fashion (10);
- Kids' Fashion (10);
- Water Bottles (8);
- Activewear (11).

## How prices were set
- **One national price per product, in US dollars.** US stores charge the same price in every state; shipping and New York sales tax are added at checkout.
- **`typical_us_retail_usd`** is the usual price range for comparable unbranded products at major US retailers and marketplaces. It is a general market range, not a live price check.
- **`suggested_price_usd`** sits in the lower half of that range and ends in .99. This keeps it competitive, not inflated. Every suggested price falls inside its range.
- **Products are generic and unbranded.** Brand names are not used unless the store actually sells that brand.

## Before any product goes live
1. **Supplier and cost.** Confirm a supplier for each product and check that the price covers cost, shipping and payment fees. Change the price if it doesn't.
2. **Photos.** Add real photos of the item being sold, supplied by the owner or the supplier with the right to use them. Photos are never taken from other stores.
3. **Stock.** Enter stock, or the supplier's availability, so the store never sells what it cannot ship.
4. **Fit details.** Each auto accessory needs its fit stated (wiper length, bulb type, windshield size).
5. **Loading.** Once the database accepts USD (step 3 in `docs/market-transition.md`), the products are entered as drafts, and the owner publishes each one when items 1–4 are done.

## Loaded on 2026-12-08 (owner: "Approve USD database change. Go on as you recommend. Costs just put yours based on market.")
- `catalog_data.py` holds the products, options and prices. `make_sql.py` turns it into `hugchoice-us-catalog-load.sql`, which was applied in one transaction:
  - 5 categories, 53 products and 380 variants (one per size and color);
  - opening stock of 25 per variant, recorded as `restock` movements.
- **No "compare at" prices.** A crossed-out price is only shown when the product was really sold at that price; US advertising rules require this.
- **Stock of 25 per variant is a placeholder.** Replace it with real availability before card payments are switched on.
- **Photos:** 49 products show a representative photo from Unsplash (free licence, hotlinked from images.unsplash.com as Unsplash requires). Each product page credits the photographer: "Photo by NAME on Unsplash" (`src/config/photo-credits.ts`). The other 4 (tire inflator, car sun shade, tumbler, water jug) show "Photo coming soon" for now. Replace these with the real supplier photos before payments go live. The Unsplash API key lives only in the cloud session, never in this repository.

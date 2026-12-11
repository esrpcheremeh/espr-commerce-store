# Market transition plan: Ghana (ESPR) → United States (Hug Choice LLC)

Status: **plan for owner approval** (2026-12-07). Nothing here has been changed in production.

## Principles
- **Three layers, changed independently.** No multi-tenant system: one store, one market at a time.

  | Layer | What it covers | Where it lives |
  |---|---|---|
  | Commerce engine | Catalogue, cart, checkout, orders, admin, RLS | the application code |
  | Brand | Name, logo, colours | `src/config/brand.ts` |
  | Market | Country, currency, address, delivery, payments, tax, policies | `src/config/market.ts` plus per-market data files |

- **The database stays the source of truth.** Prices, delivery fees and totals are calculated in SQL, never in the browser.
- **Currency.** Prices are not converted from cedis. USD prices are set by the owner for each product.
- **No invented facts.** Shipping rates, carriers, payment availability, sales-tax rules and business details all come from the owner or the providers.
- **The Ghana market is kept**, not deleted (see `design-archive/ESPR-Ghana/`), so the business can move back.

## Where things stand (live, read-only check 2026-12-07)
- **Data:** 0 real products, 20 starter products priced in GHS, 0 orders, 0 real orders. No customer or order data needs converting.
- **Currency in the database:**
  - `orders.currency` and `payment_transactions.currency` have a `CHECK (currency = 'GHS')` constraint.
  - `product_variants.currency` defaults to GHS.
  - Money columns are integer minor units named `*_pesewas`. They work for cents unchanged.
- **Tax:** `orders.tax_pesewas` already exists and is part of the generated `total_pesewas`. It is always 0 today.

## Market-specific dependencies (full inventory)

| Area | Ghana today | Where | US change needed | Needs from owner |
|---|---|---|---|---|
| Currency and number format | GHS, `en-GH` | `src/lib/money/format.ts` (`formatMoney`, by market) | **Done in code (step 2):** USD `$1,234.56`, `en-US`. Still needed: allow USD in the DB currency check (step 3). | — |
| Product prices | Starter products in GHS | `products` / `product_variants` (`is_starter`) | Remove the starter products (existing one-click action) and publish real products priced in USD | **USD price list for real products** |
| Address format | Place, city, 16 regions, GhanaPost GPS, landmark | `src/config/locale.ts`, `ghana-places.ts`, `features/delivery/*`, checkout, account addresses, `place_order` address validation | Street address, apt/suite, city, state (50 states + DC, plus territories if served), ZIP / ZIP+4. US address search. | States served; PO boxes allowed?; military (APO/FPO) addresses? |
| Delivery pricing | Distance from Osu, Accra (`private.espr_delivery_fee`, `src/config/delivery.ts`) | config, SQL, PDP delivery card, checkout, shipping page | Shipping rates by method or zone, set by the owner or a carrier service. Replaces the distance formula for the US market. | **Shipping methods, carriers, rates and delivery times; free-shipping threshold, if any** |
| Payments | MoMo (MTN, Telecel, AirtelTigo), card, pay on delivery (simulated) | checkout, orders hub, `place_order` (`momo`/`card`/`cod`), policies | Card, Apple Pay and Google Pay through a payment provider (e.g. Stripe), using provider-hosted checkout and verified webhooks. No pay on delivery. | **Approve a provider (paid per transaction)** and its account |
| Sales tax | None | `orders.tax_pesewas` (0) | Tax by destination state. Use the provider's tax service, or rates the owner's accountant confirms. | **Accountant advice: where the LLC must collect sales tax (nexus)** |
| Phone numbers | Ghana mobile (+233) for checkout, WhatsApp deals and reminders | `local-orders.ts` (normalise/format), checkout, deals sign-up, `save_marketing_consent` | US numbers (+1, 10 digits). The consent function already accepts international numbers. | Keep WhatsApp, or use SMS/email for US customers? (SMS is paid.) |
| Store details | Accra CBD address and map, hours, +1 phone and WhatsApp numbers | `src/config/site.ts`, contact/about/policies, map | US business address, phone, email, hours | **Registered US address (or the address to publish), phone, email, hours** |
| Policies | Written for Ghana (DPC, 7-day returns, Ghana delivery) | `(storefront)/{privacy,terms,shipping,returns}` | Rewritten for US customers: US privacy, state privacy rights where they apply, US-style returns and shipping, and the LLC's governing state | **State of registration; returns window; refund method.** A lawyer should review. |
| Home and marketing copy | "Shop Quality Products in Ghana" + flag; trust strip (Ghana delivery, MoMo, 7-day returns) | `src/config/market.ts` (`hero`, `promises`) | US wording once shipping, payment and returns are decided | Delivery and returns promises |
| Language and dates | `en-GH`, Accra time zone | `<html lang>`, `src/lib/time/format.ts` | `en-US`, and the store's US time zone | Store time zone |
| Ads | Meta Pixel and Google tag after consent; IDs not set | `features/marketing/ads.ts`, `NEXT_PUBLIC_META_PIXEL_ID`, `NEXT_PUBLIC_GOOGLE_TAG_ID` | No change: integration points and the consent banner are ready, and tracking stays off until the IDs are added | Pixel ID and Ads tag (later) |

## Owner decisions (2026-12-08)

| Topic | Owner's answer | Applied | Still open |
|---|---|---|---|
| Company name | **Hug Choice LLC** | Footer, policies and copy use it. The logo artwork ("Hugchoice llc") is unchanged. | — |
| Logo and favicon | Brand pack supplied | Favicon and app icons replaced. The logo SVGs wrap images, so the site keeps its sharper 754 px logo. Originals are in `docs/design/hugchoice/originals/`. | A true vector logo from the designer's source file |
| Shipping area | **All states** | US market promise: "Ships to all 50 states". The address form offers the 50 states and DC. | Shipping methods, rates and delivery times |
| Base and time zone | **New York** | Time zone `America/New_York` | — |
| Store address | "Publish any street address"; the business operates remotely | No street address is published, because a made-up address would mislead customers. Pages say "based in New York, United States". | A real mailing address, if the owner wants one shown |
| Phone, WhatsApp, email | Keep the current ones | Unchanged: phone +1 717 800 7732, WhatsApp +1 (717) 885-4416, email. The 717 area code is Pennsylvania. | — |
| Opening hours | **Monday to Saturday, 8:00 am to 5:30 pm** | US market: "Monday to Saturday, 8:00am to 5:30pm Eastern time" | — |
| Sales tax | **Registered in New York only** | Policies: New York sales tax on orders shipped to New York; no tax collected for other states | — |
| Products and prices | Auto accessories, women's and kids' fashion, water bottles, activewear; prices within US norms | 53-product proposal with suggested USD prices in `docs/catalog/` | Supplier costs and photos; approval of step 3 |
| Meta Pixel, Google Ads | Later | Still off | IDs later |

### Step 3: database changes for USD (owner-approved and applied 2026-12-08)

The live database accepts only GHS: `product_variants`, `orders` and `payment_transactions` each have `CHECK (currency = 'GHS')`. Proposed migration `20261208120000_usd_currency.sql`:

1. Replace each of the three checks with `CHECK (currency IN ('GHS', 'USD'))`. Existing rows are unaffected, and no table is added.
2. No change to `place_order` yet. US orders stay closed until payments (step 4) and New York sales tax (step 5) are built. The site shows "Online ordering opens soon".

Data changes, also only with approval:
- add the five US categories;
- hide the five Ghana categories;
- archive the 20 starter products;
- load the US catalogue as drafts (`docs/catalog/`).

How it is checked:
- validated on an isolated database first;
- applied in one transaction and recorded in the migration history;
- types regenerated afterwards.

### Sales tax plan (step 5)
- **Where tax is collected.** A seller collects sales tax only in states where it must register with that state's Department of Revenue (it has "nexus" there).
  - **New York:** the home state, so it starts here. The DOR is the NYS Department of Taxation and Finance.
  - **Other states:** a state is added when the LLC registers there. That happens when the store passes that state's sales threshold, or if it has staff, stock or an office there.
  - **Pennsylvania:** a PA phone number alone does not create nexus. Stock or a person working in PA would.
  - Collecting tax in a state where the LLC is not registered is not allowed. So the default is no tax outside registered states.
- **Rates.** Rates come from each DOR's published rate tables and are stored in a small rate table keyed by state and locality.
  - New York rates depend on the delivery address: the 4% state rate plus a local rate that differs by county and city.
  - The tax is calculated when the order is placed, stored in `orders.tax_pesewas`, and shown before payment.
  - Rates change, so the table records each rate's source and date.
- **Alternative.** The payment provider's tax service (e.g. Stripe Tax) does this automatically, but it is paid per transaction and needs owner approval.
- **Before launch:** the owner's accountant confirms the registrations. A rate table is only as right as its upkeep.

### Prices plan (step 7)
- **One national price per product.** US stores normally charge the same price in every state; shipping and tax are added by destination.
- **Market research for each product.** Once real products are added (name, brand, model, cost), we compare each one with the price on leading US marketplaces and suggest a USD price. The owner sets the final price.
- **The 20 starter products are placeholders.** They are not priced or converted; they are removed before launch.

## Proposed sequence (one workflow at a time, each verified before the next)
1. **Brand.** This PR. The Hug Choice identity is previewed on a branch, and production stays ESPR until the owner approves.
2. **Market layer in code.** *Done 2026-12-07, behind `NEXT_PUBLIC_MARKET=us` (Ghana remains the default).* Add a US market to `src/config/market.ts`:
   - US address form with state and ZIP validation;
   - USD formatting;
   - US phone format.

   Behind configuration only; no production switch.

   What it does in a US build:
   - prices in dollars;
   - US checkout: street, apt/suite, city, state (50 states + DC), ZIP or ZIP+4, US phone;
   - card only;
   - shipping and sales tax shown as "To be confirmed".

   What is held back until the database accepts US data (`databaseReady: false`):
   - placing an order (the customer sees "Online ordering opens soon");
   - the WhatsApp sign-up;
   - the Ghana delivery estimate on the product page.

   Not yet adapted, because they need owner content (steps 6–7):
   - policy pages and the product page "Shipping & Returns" tab;
   - help, store details;
   - account addresses.

   The sample catalogue still holds cedi amounts, which a US build shows with a dollar sign. These are not prices and must be replaced by the owner's USD price list.

   Defaults to confirm:
   - time zone (Eastern until the owner confirms);
   - card brands listed (Visa, Mastercard, American Express, Discover; depends on the provider).
3. **Database (owner-approved migration).**
   - Allow USD in the currency checks.
   - Store the currency on every price.
   - Add US address validation and a shipping-rate function in `place_order`, using rates the owner supplies.
   - Tested in an isolated database first.
4. **Payments.** Connect the approved provider: hosted checkout, webhook verification, idempotent payment records.
5. **Tax.** Once the owner and accountant decide, compute it through the provider's tax service or confirmed rates.
6. **Policies and store details.** Rewrite with the owner's US details; legal review recommended.
7. **Catalogue.** Owner publishes real products in USD; the starter products are removed.
8. **Switch.** Set `NEXT_PUBLIC_BRAND=hugchoice` and the US market in production, then run the end-to-end checkout test.

## Risks
- **Logo quality.** We only have a 754-pixel image, not vector artwork. Print and large banners need the original.
- **Name mismatch.** The artwork says "Hugchoice llc"; the registered name is "Hug Choice LLC".
- **Sales-tax exposure.** Selling without the right tax setup can create liabilities. Get professional advice before launch.
- **Payment provider.** Paid per transaction, needs owner approval and an account in the LLC's name. Until then checkout stays simulated.
- **WhatsApp reach in the US** is lower than in Ghana. Email or SMS reminders may be needed (SMS is a paid service).
- **Prices.** The current catalogue is in GHS and must not be converted. It needs a USD price list.

## Policy pages: information still needed (internal, 2026-12-11)
The US policy pages use only the terms in `src/config/us-policies.ts`, `site.ts` and `market.ts`. Still to be confirmed by the owner (and a lawyer, as recommended above) before these can be extended:
- **Return address and return carrier:** pages say we send instructions and a label; no return address is published (`MARKET.store.address` is null).
- **Change-of-mind return label price** (pages say "a discounted label") and who pays freight pickup for a change-of-mind return of a large TV.
- **Refund method for payments other than card** (card is the only method today) and whether gift cards exist (Returns lists them as non-returnable).
- **WhatsApp for US customers** (Returns links to WhatsApp; the decision is open, see Store details above).
- **Sales tax outside New York** and the California e-waste fee wording, once the tax provider is chosen.
- **Warrantor mailing address:** the ESPR Limited Warranty names Hug Choice LLC, New York, United States, with email and phone. US written-warranty rules expect the warrantor's name and address, so a mailing address should be added once one is chosen (`MARKET.store.address`).
- **Removed 2026-12-11:** the Terms sentence about auto accessories (not part of the ESPR catalogue).


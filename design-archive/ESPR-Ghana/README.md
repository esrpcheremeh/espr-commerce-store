# ESPR Commerce Store — Ghana identity and market (permanent archive)

Archived 7 December 2026, before the rebrand to **Hug Choice LLC** (USA). The owner intends to move the business back to Ghana later; everything needed to restore the Ghana storefront is here or referenced here. **Do not edit or delete files in this folder.** `CHECKSUMS.sha256` lets anyone verify nothing has changed (`sha256sum -c CHECKSUMS.sha256` from this folder).

## Contents

| Folder | What it holds |
|---|---|
| `brand/originals/` | The logo and favicon SVGs exactly as the owner supplied them (2026-12-06). Byte-identical to the files the site used. |
| `brand/` | Files the site used: full-colour logo, favicon, Apple touch icon (180 px), PWA icons (192, 512, maskable 512). Plus two monochrome versions: `espr-logo-white.svg` (footer and dark panels) and `espr-logo-navy.svg` (one-colour print). Both are the original paths with only the fill colour changed. |
| `mockups/` | Owner-approved designs: mobile home, footer, product details page. |
| `screenshots/` | The finished site on 7 Dec 2026, 16 pages at phone (390 px) and desktop (1440 px) widths. Pages: home, shop, category, deals, product, cart, checkout, tracking, contact, about, shipping, sign in, sign up, admin overview, admin orders, admin WhatsApp reminders. |
| `design-system/` | `DESIGN_SYSTEM.md` and `brand-assets.md` as of the archive date. `tokens.css` holds the colours, radius and shadows. `globals.css` is the full stylesheet. |
| `market-config/` | Ghana market settings: `site.ts` (store details), `delivery.ts` (distance pricing from Osu, Accra), `ghana-places.ts` (places with coordinates), `locale.ts` (16 regions). |
| `market-config/policies/` | Privacy, terms, shipping, returns, about and contact pages as written for Ghana. |
| `market-config/database/` | The delivery-fee migration that mirrors `delivery.ts` in the database. |

## The ESPR Ghana identity
- **Logo:** navy and orange shopping bag with cart and motion lines, with the "ESPR Commerce Store" wordmark. Tagline: SHOP • ORDER • RECEIVE.
- **Colours:**

  | Role | Hex |
  |---|---|
  | navy | `#082D55` |
  | navy-700 | `#0D3D70` |
  | navy-50 | `#E8EEF5` |
  | royal (banner and footer sweep) | `#0B3A6B` |
  | accent orange | `#FF7900` |
  | accent-600 | `#E56B00` |
  | accent-700 (orange text) | `#C25700` |
  | accent-50 | `#FFF3E8` |
  | canvas | `#F6F8FA` |
  | ink | `#172536` |
  | muted | `#526274` |
  | line | `#DCE3EA` |
  | success | `#167447` |
  | danger | `#B42318` |
  | warning | `#8A5300` |

- **Owner decision:** white text on orange buttons (2.6:1 contrast, accepted by the owner).
- **Typography:** system sans-serif stack (no font files used).
- **Market:**
  - Currency: GHS, stored as pesewas.
  - Delivery: priced by road distance from Osu, Accra; 1–2 days around Accra, 2–5 days elsewhere; all 16 regions; GhanaPost GPS addresses.
  - Payments: MTN MoMo, Telecel Cash, AirtelTigo Money, Visa/Mastercard, pay on delivery (simulated until a provider is connected).
  - Phone numbers: Ghana mobile (+233).
  - Home banner: "Shop Quality Products in Ghana" with the Ghana flag.
  - Policies: written for Ghana (Data Protection Commission, 7-day returns).

## Missing assets (not available to archive)

These were not found in the repository or the session uploads. Ask the owner or designer for the originals rather than recreating them.

1. **Approved desktop home mockup:** recorded as approved on 2026-12-06 but not saved as a file.
2. **Approved iPhone/Android home variants:** only one mobile home mockup is on file.
3. **Mockups for other pages:** contact, about, policies, checkout and login were built from written instructions; no image mockups exist.
4. **Original banner photography:** the hero images were cut from the mockups (`public/preview/hero-*.webp`), so no full-resolution source exists.
5. **Logo variants:** no stand-alone tagline lock-up, PNG master or print (CMYK) version was supplied.
6. **Brand fonts:** none were specified.

## Restoring the Ghana storefront

The platform is now split into three parts that can be changed independently:

| Part | What it covers | Where it lives |
|---|---|---|
| Commerce engine | Catalogue, cart, checkout, orders, admin | the application code |
| Brand | Name, logo, icons, colours | `src/config/brand.ts` plus the `[data-brand]` colours in `src/styles/globals.css` |
| Market | Country, currency, delivery, payments, policies | `src/config/market.ts` plus the Ghana data files |

1. **Brand:** set the Vercel variable `NEXT_PUBLIC_BRAND=espr`. `espr` is also the default when the variable is not set. The ESPR logo, icons and colours come back unchanged.
2. **Market:** select the Ghana market in `src/config/market.ts`. The Ghana data files are kept in the codebase, with copies in `market-config/`. The database delivery function is in `market-config/database/`.
3. **Policies:** restore the Ghana texts from `market-config/policies/`. Update the dates and the Data Protection Commission registration number first.
4. **Exact copy of the code:** the branch `claude/espr-ghana-design-2026-12-07` (commit `fd28aa4`) is a frozen copy of the entire site on the archive date. Start a new branch from it, or copy files from it.

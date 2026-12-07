# ESPR Commerce Store — Ghana design (archived 2026-12-07)

The complete look of the Ghana storefront as it stood on 7 December 2026, kept so it can be brought back when the business moves to Ghana. Owner decision 2026-12-07: the company is now **Hug Choice LLC** (USA); the Ghana design is stored here and the site will be adapted for the US market.

## What is here
| Item | Where |
|---|---|
| Logo, favicon and app icons (approved ESPR navy/orange bag-and-cart mark) | `brand/` (copies of `public/brand/`) |
| Colours, radius, shadows, font stack | `tokens.css` (copy of the `@theme` block in `src/styles/globals.css`) |
| Every main page, phone (390 px) and desktop (1440 px) | `screenshots/mobile-*.jpg`, `screenshots/desktop-*.jpg` |
| Photo credits and logo rules | `../brand-assets.md` |

Screenshots: home, shop, category, deals, product, cart, checkout, order tracking, contact, about, shipping, sign in, sign up, admin overview, admin orders, admin WhatsApp reminders.

## Ghana-specific choices (to restore later)
- Currency GHS (pesewas in the database), prices like `GHS 650.00`.
- Delivery priced by road distance from Osu, Accra; 16 Ghana regions; GhanaPost GPS addresses (`src/config/delivery.ts`, `src/config/ghana-places.ts`, `private.espr_delivery_fee`).
- Payments: MTN MoMo, Telecel Cash, AirtelTigo Money, Visa/Mastercard, pay on delivery (simulated until a provider is connected).
- Ghana mobile numbers (+233) at checkout and for WhatsApp deals.
- Hero "Shop Quality Products in Ghana" with the Ghana flag; Accra Central (CBD) address and map.
- Policies written for Ghana (Data Protection Commission, 7-day returns).

## Restoring the exact code
The branch **`claude/espr-ghana-design-2026-12-07`** is a frozen copy of the whole site at this point (do not commit to it). To bring the Ghana version back, start a new branch from it or copy individual files from it.

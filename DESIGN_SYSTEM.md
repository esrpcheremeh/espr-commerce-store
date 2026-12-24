# Design system

> **Governed by `HUG_CHOICE_DESIGN_CONSTITUTION.md`** (owner-adopted 2026-12-14). Read it first. This document records the approved, more specific implementation of it (tokens, layouts, components). Conflicts are listed in its Annex A for the owner to decide; never resolve them silently.

## Identity
ESPR Commerce Store. Approved concept: navy and orange shopping bag/cart with motion lines, favicon left of wordmark with breathing space, transparent background, tagline SHOP • ORDER • RECEIVE where appropriate. Preserve original geometry and typography of approved assets; do not redraw, stretch or add a blue tile behind the favicon. Obtain actual approved SVGs before final branding; no source assets are embedded here.

## Brands (2026-12-07; colour source of truth revised 2026-12-14)
Colour tokens are named by role (`navy`, `royal`, `accent`, `complementary`, neutrals). **The official ESPR logo is the source of truth for every colour** (`HUG_CHOICE_DESIGN_CONSTITUTION.md` section 2 and Annex E, owner 2026-12-20). Values live in `src/styles/globals.css` (`@theme`, one palette for every brand) and are mirrored for emails, Stripe and metadata in `src/config/design-tokens.ts`; `design-tokens.test.ts` keeps them identical and checks contrast. Components never use a brand name or a raw colour value; ESLint rejects hex and `rgb()` literals in `src/`.
- **Logo:** the ESPR logo with the slogan "Choose Smart. Live better." (`public/brand/espr/espr-logo.svg`, shown only through `BrandLogo`) on every surface and in every brand configuration; names are unchanged (production: Hug Choice, `NEXT_PUBLIC_BRAND=hugchoice`; company: Hug Choice LLC).
- **Earlier identities:** the Hug Choice logo palette is recorded in `docs/design/hugchoice/README.md`; the ESPR Ghana design is archived in `design-archive/ESPR-Ghana/`.

## Brand tokens (from the ESPR logo)
| Token | Value | Usage |
|---|---|---|
| navy (primary) | #012A74 | navigation, headings, primary text, footer (logo lettering navy) |
| royal (secondary) | #0355DE | banner gradient, section bars, footer sweep (logo swoosh blue) |
| accent | #D90202 | primary actions, sale, highlights (logo red #FC0303 deepened; white text 5.3:1) |
| complementary | #0355DE | logo swoosh blue; `complementary-700` #0144B6 for text on white |
| surface | #FFFFFF | cards and pages |
| canvas | #F6F8FA | page and admin background |
| ink | #172536 | body text |
| muted | #526274 | secondary text and placeholders |
| line | #DCE3EA | dividers |
| line-strong | #7B8794 | field and control borders (3.66:1) |
| success / warning / danger | #167447 / #8A5300 / #B42318 | system feedback only |
| star | #F5A400 | review stars |
| whatsapp / whatsapp-dark / whatsapp-chat | #25D366 / #075E54 / #ECE5DD | WhatsApp entry points only; white text or icons only on `whatsapp-dark` |

Shadows are tokens tinted with the logo navy: `shadow-card`, `shadow-raised`, `shadow-bar`, `shadow-cta`, `drop-shadow-photo`, `inset-shadow-shelf`.

## ESPR tokens (archive; role `accent` was named `orange` before 2026-12-07)
| Token | Value | Usage |
|---|---|---|
| navy | #082D55 | navigation, headings, primary text |
| accent (orange) | #FF7900 | brand accents, primary action background (white text, owner decision) |
| royal | #0B3A6B | banner gradient, footer sweep |

Neutral and semantic tokens are shared with Hug Choice.

Use semantic CSS tokens, not scattered hex values. Proposed font: system sans-serif, with optional approved Inter. Base 16px storefront, 14–16px admin, headings 20–32px. Spacing scale 4,8,12,16,24,32,48px; radius 6–12px; restrained shadows. Meet WCAG 2.2 AA contrast, keyboard focus and accessible names. Never rely on color alone. Orange on white is not automatically accessible; test contrast.

## Storefront
Search prominent below or within compact navigation depending on width; category menus progressively disclose options. Real product photography, clear GHS price, availability, delivery information and purchase action. No invented reviews, scarcity or discounts. Product cards follow the universal product card standard below (4:3 image on white, lazy loading with reserved space). Use approved imagery only.

## Layout standards (owner-approved home-page mockup, 2026-12-11)
Permanent rules for the storefront frame and home page; every page shares the frame so edges line up.
- **Frame:** `container-page`, max 1680px (105rem); side padding 16px phones, 24px from 768px, 28px from 1280px. Header and page content use the same frame.
- **Header (simplified, owner 2026-12-11):** logo, main nav as text labels only (Home, Shop, Categories with a dropdown chevron, Deals, Track Order, Help), then a user icon with "Sign In" (signed in: "My Account") on one line, and the cart with a red count badge (shows 0 on desktop). No dividers, nav icons or taglines. Nav labels never wrap; larger sizes from 1536px. Active item: red text and a 3px red underline.
- **Top block:** desktop grid of sidebar (256px; 320px from 1280px) + main column, 20px gap. The main column holds the search row (field plus a separate red Search button) and the banner. The sidebar stretches to the exact height of search + banner: top and bottom edges align. Sidebar: navy "All Categories" header, equal-height rows (icon, name, chevron), white space only at the bottom.
- **Banner (US):** navy-royal-navy gradient, red-barred eyebrow ("Premium Electronics"), two-line italic headline with the place in a red tag, category lineup, red Shop Now button with soft shadow, product art on the right faded in from the left. Swipe slides and dot controls stay; no auto-advance. Height 288px tablet/desktop, 328px from 1280px.
- **Trust strip:** full width under sidebar and banner; four equal cells with thin dividers; red outline icons; bold navy title, muted line from the market config.
- **Section bars:** "Shop by Category" is a navy-to-royal bar with white title and "View All Categories" link; 12–16px below it, the cards.
- **Category cards:** equal width and height in one row (2 columns on phones, 4 on desktop), identical 8:3 image areas, 12px radius, aligned left edges and equal gaps. Art from `src/features/marketing/home-art.ts` (2x, 768x288), else the category image, else a white icon. Never a plain grey image area.
- **Category card tones** (from the approved mockup; utilities in `src/styles/globals.css`, mapping in `categoryTone()`):
  - ESPR TVs: `card-tone-sky`, a soft sky-blue gradient (#6fb1f0 at the top to #e2eafe at the bottom).
  - ESPR Audio: `card-tone-blue`, a cool blue gradient (#95c6f7 to #3591e4 across, easing to #d5e5ff).
  - ESPR TV Accessories: `card-tone-lavender`, a subtle lavender gradient (#b0affc to #9490fa across, easing to #f1effd).
  - ESPR Charging: `card-tone-ice`, a light ice-blue gradient (#90affb to #6087e5 across, easing to #d5e6fb).
  - Other categories take these four tones in order. The tone sits behind the art so edges blend; a soft inner shadow at the bottom of the image gives depth.
- **Card art:** realistic renders of the ESPR product on its tone, with natural contact shadows; no cut-outs on grey, no other brands.
- **Card footer:** white, with the category icon and bold name in navy, and a red round arrow on the right.
- **Card hover:** the card lifts 2px and moves from `shadow-card` to `shadow-raised` over 300ms; the art zooms to 104% over 500ms; the arrow nudges right. All motion is off with reduced-motion settings.
- **Spacing and shape:** 16–20px gaps between blocks, 24–28px between sections; radius 12px for cards, bars and inputs, 16px for the banner; shadows `shadow-card` at rest, `shadow-raised` on hover. Icons 20–24px in lists, 36–40px in the trust strip.
- **Imagery:** banner and category art may use approved renders of the store's own products (current files cut from the owner's mockup; replace with higher-resolution originals when supplied). Product listings use real photos of the item sold (see "Product imagery"). Never other brands' product photos.
- **Check at** 390, 1024, 1280, 1440 and 1672px wide before merging layout changes.

## Product card (universal standard, owner 2026-12-11)
One component, `src/features/catalog/components/product-card.tsx` (`ProductCard`, `ProductGrid`, `ProductRail`), is used on the home page, categories, search results, deals, related products and recently viewed. Pages never build their own product card.
- **Shape (compact revamp, owner 2026-12-24; benchmarked on Amazon and Kilimall):** white card, 1px `line` border, 6px radius, `shadow-card` (faint; `shadow-raised` on hover, no lift); every card in a row has identical width and height. Grid gaps are **4px** horizontally and vertically at every width so cards almost touch but stay separate. Columns: 2 on phones, 3 from 640px, 4 from 1024px (1280px beside the filter sidebar), 5 on very wide screens; home sections 2 then 4 (`ProductGrid`).
- **Image area:** fixed 4:3 ratio on white; the photo fills it (`object-contain`, 5% padding; full-frame photos cover). No product photo: the category tone with a white category icon. Round heart (save) at the top right; the red discount badge (top left, `DiscountBadge`) only for a genuine discount; otherwise "New" when the catalogue says so. Never both.
- **Body (compact, 8px sides on phones, 12px from 768px, 16px and larger type from 1536px):** name in bold navy, two lines reserved; a short description of up to two lines, made of whole sentences from the product description (`cardBlurb`: about 64 characters on phones, 110 from 768px, cut at a word with an ellipsis only when the first sentence is too long; lines reserved when empty); the rating line; the price in red (`PriceTag` `tone="sale"`) on one line with no visible "from" (owner 2026-12-24; screen readers still hear it), followed by a genuine discount's original price struck through in US dollars, or, without a discount, the charged USD amount in grey when the price is shown in the visitor's currency (the charged price is never struck); the stock line from live variant stock ("In stock" in green with the stock icon, or "Out of stock"); then the navy full-width button (Add to Cart, Choose Options for several options, Out of stock disabled). Every row sits on the same line across a row of cards.
- **Rating line (owner 2026-12-11; order 2026-12-24):** the average to one decimal, five gold stars (`star` token, filled to the nearest half) and the count, as on Amazon and Kilimall: "4.8 ★★★★★ (286 reviews)" from 768px, "4.8 ★★★★★ (286)" on phones so it never wraps. It links to the product's Reviews tab. Before the first review it reads "No reviews yet" with one outline star. Ratings come only from `v_product_ratings` (published customer reviews); never seeded, imported from elsewhere or invented.
- **Real data only:** no invented ratings, review counts, discounts, scarcity or badges.
- **Hover:** the card lifts 2px and moves to `shadow-raised` (300ms); the photo zooms to 104% (500ms). Off with reduced-motion settings.
- The product page gallery and quick view use the same tone and photo treatment (`ProductImage`, `ProductGallery`).

## Product listing (owner 2026-12-11)
`ProductListing` serves `/products` (all products and search results) and `/categories/[slug]`. Everything is in the URL (`category`, `brand`, `min`, `max` in whole dollars, `rating`, `stock=in`, `deals=1`, `sort`, `view=list`, `page`), so a filtered page can be shared, refreshed and navigated back to.
- **Filter sidebar** (`ListingSidebar`): a white panel with a navy "Filters" title bar, sticky beside the results from 1024px; below that it opens as a left drawer from the "Filters" button (with the number of active filters), ending in "Show N products". Groups, divided by thin lines: Category (links with counts; the current one on navy-50), Price (min and max inputs, "Apply price", the current price span), Brand (only when there are two brands or more), Customer rating ("4 stars & up" … "1 star & up"; only once a product has a real customer rating), Availability (In stock), Offers (On sale; only when a product has a genuine discount). Every option shows how many products the shopper gets by choosing it, counted with the other active filters. Options with none are disabled.
- **Results bar** (`ListingToolbar`): "Showing 1–12 of 29 products"; Sort by (Best match for searches, otherwise Name A–Z; Price low to high, Price high to low, Top rated, Biggest discount); the Grid/List toggle (navy when selected). Active filters show below as removable chips with "Clear all".
- **Grid view:** the universal product card, two per row on phones, three from 640px, four from 1536px.
- **List view** (`ProductRow`): one product per row with the photo on its category tone (discount badge top left, heart on the photo), category, name, rating line, two-line description (from 640px), and the price with Add to Cart on the right (below the text on phones).
- No invented counts, ratings or offers: every number comes from the catalogue and customer reviews.

## Prices and discounts (owner 2026-12-11)
One rule and one set of components, so cards, the product page, Quick View, cart and checkout always agree.
- **Genuine discounts only:** `discountOf()` in `src/features/catalog/pricing.ts` decides. A discount exists only when the variant's verified original price (`compare_at_price` in the database) is above its selling price and the saving is at least 1%. Percentages round down, so the badge never overstates the saving. With no genuine discount only the regular price shows: no badge, no strikethrough, no savings line. Never type an original price that was not really charged; prices come from the database, never the code.
- **Price (`PriceTag`):** selling price in extra-bold navy; the original price beside it, smaller, grey (`muted`) and struck through, read as "Now … Was …" by screen readers. Card size: 18px/20px; product page and Quick View: 24px/30px.
- **Badge (`DiscountBadge`):** one compact red (`danger`) "-N%" badge, top left on the product photo, read as "N% off". Cards show the cheapest variant's discount; the product page badge, price, original price and "You save $X (N%)" line (`SavingsNote`, red, under the price) follow the variant the shopper picks.
- **Alignment:** on cards the price row sits directly above the button, which is pinned to the bottom, so prices, card heights and buttons line up across a row whether or not a product is discounted. On narrow phone cards a long original price may wrap under the selling price.
- **Cart and checkout:** the price check (`/api/catalog/variants`) returns each variant's current price and verified original price. Cart lines show "$X each" with the struck original; cart and checkout summaries show a red "You save $X" row under the subtotal. That row is display only: the subtotal is already the discounted price, and the server prices every order from the database.
- No decorative extras: no second discount pill beside the price, no "sale" ribbons, countdowns or invented "was" prices.

## Product reviews (owner 2026-12-11)
Reviews tab on the product page (`ProductReviews`, `src/features/reviews/`): the average in large navy figures with stars and count, a 5-to-1 star breakdown, then reviews newest first (stars, title, name, date, green "Verified purchase" when the database confirms a delivered real order). Signed-in customers write one review per product (star picker, title, text, the name shown, first name and last initial by default; the email is never shown), and can edit or delete it; it is published at once. Visitors and guest checkout sessions see "Sign in to write a review". Admins hide or show reviews at `/admin/reviews` and cannot change a customer's words. Before the first review: "No reviews yet. Be the first to review this product."

## Review request email (owner 2026-12-11)
One plain email per real delivered order, 5 days after delivery (`src/features/reviews/request-email.ts`). White card on the canvas grey, navy header with the store name, then: greeting by first name, "Your order … was delivered a few days ago", an even-handed ask ("Good or bad, an honest review helps other shoppers choose"), and one row per product not yet reviewed with a red "Write a review" button linking to the product's Reviews tab. Footer: why they got it, the unsubscribe link and the business mailing address. Subject: "How is your <product>?" (one product) or "How are your <store> products?". Never offer a reward, discount or entry for a review, never ask only happy customers or for "5 stars", and never send for test-mode orders. Unsubscribe page `/unsubscribe`: one confirm button, no sign-in. Admin → Reviews shows whether sending is on, what is missing and a preview.

## Product gallery (owner 2026-12-11)
`ProductGallery` on the product page; the same rules apply to every product image on the storefront (cards, quick view, home category art).
- **Clean image:** the photo is unobstructed. Only the white wishlist heart (top right) and the red discount badge of the chosen variant (top left, genuine discounts only) sit on it. No share, copy link, maximise, full-screen or zoom controls, no previous/next arrows and no other floating icons or overlays.
- **Navigation:** clickable thumbnails below the image (current one outlined in navy), swipe on touch screens, and Left/Right arrow keys. The image changes with the 220ms `photo-in` fade.
- **Premium 3D presentation:** the frame tilts up to 5° toward the mouse with a 1.5% lift (300ms ease-out); off for touch and reduced-motion settings. Cut-out photos keep their soft drop shadow on the category tone.
- **Image protection:** every product image renders through `ProductPhotoImg`, which blocks dragging, the right-click menu and the long-press save callout where the browser allows. This deters casual copying only; the files are still public.
- Illustration caption and photo credits show as plain text under the gallery, never on the image.

## Search (owner 2026-12-11)
One search field, `SearchBox` (header and home page), built from modular parts: `search.ts` (matching, shared with the results page), `useSearchSuggestions` (fetching) and `SearchSuggestionList` (panel).
- **As you type:** suggestions start at the first letter (120ms debounce, stale requests cancelled, recent answers cached). One letter matches word starts only; longer input also matches inside words.
- **Matching:** every word must match the name, brand, category, options, SKU or description. Plurals (cables, TVs), small typos (one for 4–6 letters, two from 7), joined or split words (power bank / powerbank, sound bar / soundbar) and common shopper words (television, earphones, cord, adapter, power strip, bracket) all find the right products. Name matches rank first, then category and options, then description.
- **Panel:** up to 8 products with photo, name with the typed letters in bold, category and price; then up to 3 categories ("cable" in ESPR Charging); then "See all N results". Arrow keys move, Enter opens, Escape closes. An empty result suggests example words, never a dead end.
- The results page (`/products?q=`) uses the same matching, so a suggestion and the full results never disagree.

## Product imagery (mandatory before publication, owner 2026-12-11)
- **No photo, no publication.** A product is published only with at least one genuine photo of the actual item sold, and keeps at least one while published. The database enforces this (migration `20261211130000_product_photo_required.sql`: new products start as drafts; publishing without a photo, or removing a published product's last photo, is refused).
- **Genuine and accurate:** the manufacturer's or authorised supplier's photos, or the store's own photography of the item. The photo must match the listing (model, ports, outlets, colours, what is in the box). No generated, stock or other brands' images on product listings; the owner's renders only as interim illustrations (below).
- **Format:** cut-out on a transparent background (PNG or WebP with transparency) so the category tone and shadow show around the product; pure white backgrounds are accepted until cut-outs are supplied. At least 1200px on the long side, product centred and fully in frame, no text overlays or watermarks.
- **Interim illustrations (owner-approved 2026-12-11):** until supplier photos arrive, a product may use an illustration cut from the owner's own ESPR product renders, only where the render matches the listing (type, ports, count, what is in the box). Files live in `public/products/illustrations/<slug>.webp` (4:3, at least 1200x900; the Smart TV art is vector-drawn at 1600x1200 by `scripts/render-tv-illustration.mjs` after the owner's render, so it stays sharp, full frame on a tone background, no buttons or text) and show full-bleed (`object-cover`) on cards and in a 4:3 gallery, with the caption "Illustration of the ESPR product. The item you receive may look slightly different." Never use a render that differs from the listing, another brand's photo or a generated image. Replace each one with a genuine photo as soon as it is supplied.
- **Representative photos (owner decision 2026-12-11, interim):** where no ESPR photo or matching render exists, a licensed photo of the same type of product may be shown: Unsplash licence only (never Unsplash+), no other brand's logo visible, US plugs and outlets where relevant, cropped 4:3 by the image host (`fit=crop`) and shown full-frame. The product page says "Representative photo of this type of product. The ESPR item you receive will look different." and credits the photographer (`src/config/photo-credits.ts`). Details such as port or outlet counts follow the listing text, not the photo. Replace each with a genuine photo as soon as it is supplied.
- **Storage:** files in Supabase Storage, one row per photo in `product_images` (`storage_path`, `alt_text`, `sort_order`, `is_primary`). Alt text describes the product.
- **Never shown:** empty cards, broken images or "Photo coming soon" text. Applies to every category, now and in future.

## Policy pages (owner 2026-12-11)
One layout, `PolicyPage` (`src/components/shared/policy-page.tsx`), for Privacy Policy, Terms & Conditions, Shipping & Delivery, Returns & Refunds and the ESPR Limited Warranty. Pages supply content only; terms and figures come from `src/config` (`us-policies.ts`, `site.ts`, `market.ts`).
- **Container:** the whole policy layout sits in one centered container (max 72rem inside the page gutter), so outer margins are equal on every screen width.
- **Header:** breadcrumb (Home / Help / page) left-aligned, then a centered block: navy extra-bold H1 with a 4px red left rule, one-sentence summary (max 42rem), and "Effective date: <date>" (`SITE.policiesUpdated`) | "Questions? Contact us" (red link to `/contact`). A thin rule separates it from the body. No hero art, boxes, icons or illustrations.
- **Body:** white page, text left-aligned for reading, 15–16px at relaxed line height, ink text, navy links underlined (red on hover). From 1024px the table of contents (15–16rem) and the text column share one row and start at the same height. Optional "At a glance" box (light canvas fill, 1px border, label on the left beside a thin divider from 768px, small red dots) with 3–5 plain points, then optional intro paragraphs.
- **Sections:** every section is numbered: a 28px red square with the white number, then a navy bold heading (20px desktop, 18px phone). Sections are divided by a 1px rule; paragraphs, bullet and numbered lists, and tables (light header row, 1px borders, horizontal scroll on phones) only. No cards, icons or decorative elements inside sections. The last section is Contact Us; a one-line "Questions about this policy?" note, separated by a rule (no box), closes the page.
- **Table of contents:** from 1024px a sticky panel (top 96px) to the left of the text: 1px border, navy title bar "On this page", numbered entries divided by 1px rules; the section being read is marked with a red left border, red text and a faint red fill (`aria-current="location"`). Links scroll smoothly (instantly with reduced motion), update the address bar and move focus to the heading. Below 1024px a compact "On this page" toggle above the text opens the same list and closes after a choice.
- **Content rules:** plain, professional US English. Only verified business terms; never invent company details, conditions, timelines or legal commitments. Missing information is recorded internally (`docs/market-transition.md`), never shown to customers as a notice.
- The site header, footer and mobile bottom navigation stay as on every storefront page.
- **Contact, About, Help and Track Order (owner 2026-12-11)** use the same centered container and header (`PageHeader`, `src/components/shared/page-header.tsx`): breadcrumb with the page name, centered title with the red rule and summary, a thin rule, then content sections divided by 1px rules with centered navy headings. No full-width colour bands or card shadows; About's "Start shopping" button sits under the summary. On Track Order (`/track`, "My orders") the order list and empty state are centered at 48rem; order details keep their two-column layout inside the container.

## Admin
Desktop sidebar: Overview, Orders, Products, Inventory, Customers, Sales & Reports, Deliveries, Team, Settings, Logout; Marketing only when implemented. Mobile uses compact bottom navigation and More menu. Dashboard prioritizes actionable metrics, not decorative cards. Distinguish revenue, net sales and profit. Charts show real periods, units, source and empty states; no fabricated trends or decorative gradients. AI Insights is a distinct view with concise actionable cards and evidence links, not a generic chatbot dominating the dashboard.

## Component states
Every interactive component has loading, empty, error, disabled, success and focus states as applicable. Use consistent buttons, forms, tables, drawers, tabs, badges and pagination. Use skeletons only when layout is known. Confirm irreversible actions; inline validation explains recovery. Test 320, 375, 390, 430, 768, 1024 and 1440 CSS px widths, keyboard and touch. No horizontal page overflow. Approved logo variants and exact tokens remain pending asset verification.

## Checkout: address suggestions and card payment (owner 2026-12-14)
- **Address suggestions:** City and ZIP code fields are comboboxes (`PlaceCombobox`): from the first letter they list states ("Pennsylvania · state"), then cities ("Philadelphia, PA", larger cities first), and ZIP codes from the first digit ("19102 · Philadelphia, PA", the chosen city's first). Choosing fills city, state and ZIP; a city with many ZIP codes moves focus to ZIP. Keyboard: arrows, Enter, Escape. Typing freely always works.
- **Card payment:** Stripe Payment Element, styled with store tokens (navy primary, line borders, 8px radius). In the guided checkout it opens on the Review step after "Place order and pay" (the order is reserved first), with a "Pay $X" button. No test-card hint is shown (owner 2026-12-14: no test references on the storefront).
- **Tracking and receipt:** timeline steps come from the order's recorded events (placed, paid, prepared, shipped with tracking number, in transit, out for delivery, delivered); the receipt shows the legal seller name and "No. R-<order number>" once paid.
- **Demo card (owner 2026-12-14):** without Stripe keys, the Payment step shows card number, expiry and CVC filled with the 4242 4242 4242 4242 test card (editable, brand shown in the field), with no explanatory text above the fields (owner 2026-12-14: "these wordings are not needed"). Only Stripe test cards are accepted (a real number gets "This card can't be accepted. Use 4242 4242 4242 4242."); 4000 0000 0000 0002 demonstrates a decline, shown on Review with "Change payment". The payment dialog reads "Contacting the card network…", "Authorizing Visa ending 4242…", "Payment approved".

## Guided checkout (US, owner 2026-12-14)
Four steps after the cart (revision 4, constitution section 14): **1 Contact** → **2 Delivery** → **3 Payment** → **4 Review and place order** (`/checkout`, `?step=delivery|payment|review`). The cart page has no step bar; its button reads "Continue to checkout". Component: `src/features/checkout/components/us-checkout.tsx`; the Ghana archive keeps the one-page `CheckoutForm`.
- **Progress:** `StepProgress` (`src/components/shared/steps.tsx`): numbered circles joined by a line, done steps navy with a tick, the current step accent red, labels always visible (11px on phones). Each step card shows its title and "Step N of 4".
- **Back and Next:** `StepNav`, the standard for every multi-step workflow: Back is an outlined button with `ChevronLeft`, Next is the primary button with `ChevronRight`, filling the rest of the row, 48px tall, labels say where they go ("Continue to payment", "Review order", "Place order"). No arrow icons in step navigation; back links elsewhere use `ChevronLeft` too.
- **Validation:** Next checks only the current step, shows inline errors and focuses the first invalid field. Place order rechecks every step and sends the shopper to the step that needs attention.
- **Positioning:** every step change scrolls to the top of the checkout (below the sticky header) and focuses the step heading for screen readers. Browser Back and Forward move between steps.
- **Preserved details:** name, phone and address are kept for the browser tab (`sessionStorage`, cleared once the order is placed) so Back, a reload or a trip to the cart never loses them. Card details are never stored: a reload on Review returns to Payment.
- **Compact steps:** Contact holds name, email and phone (fixed 🇺🇸 +1, formatted as typed, "Valid US number" once it passes the numbering-plan checks) and, when receipt emails are set up, "Email me my receipt". Delivery holds the address (ZIP, city and state checked against each other, with a one-tap fix) and the shipping method from the database quote: name by item type, business days and dates, price. A TV to a PO box or outside the 48 states shows the reason on the shipping card and blocks Next. Payment holds only the card. Review shows one row per completed step (tick, summary, ChevronRight to change it: Contact, Delivery, Shipping, Payment), the items folded on phones, the totals, and "Place order · $total". No repeated questions.
- **Fees:** a California e-waste fee appears as its own line in summaries and receipts when the quote has one.
- **Order summary:** desktop (1024px and up): sticky sidebar with items, totals and "Edit cart". Phones and tablets: a folded "Order summary · $total" bar above the step that opens in place (on Review, the step itself lists the items instead).
- **After placing:** the order page opens with a compact confirmation (tick, "Thank you, Name! Your order is confirmed.", order number and amount, delivery dates, receipt email status, View receipt / Track order / Continue shopping), then tracking (four milestones, payment / fulfilment / refund pills, "All updates"), help and post-purchase actions by state, and "In this order" with "View receipt". The receipt page (`/track/receipt`) shows `OrderReceipt` with the private QR code, Print, Save as PDF and an 80 mm receipt-printer layout.
- **Integrity:** Place order is disabled while working and guarded against double taps; the same details reuse the same checkout key, so a retry never creates a second order. Sold-out items are listed in a notice and left out; if nothing can be ordered the page links back to the cart. The database prices the order and takes stock (never below zero).
- **Guest checkout:** no account needed (guest session, as before).

## Icons and admin navigation (constitution follow-ups, owner 2026-12-14)
- **Icon registry:** `src/components/ui/icons.ts` re-exports one Lucide icon per purpose from constitution section 3 (`IconBack` = ChevronLeft, `IconNext` = ChevronRight, `IconHome` = House, `IconAccount` = UserRound, `IconLoading` = LoaderCircle, `IconReports` = ChartColumn, …). Use it in new code. ESLint rejects the older names (`CheckCircle2`, `XCircle`, `AlertTriangle`, `AlertCircle`, `HelpCircle`, `MoreHorizontal`, `BarChart3`, `Loader2`, `Home`, `User`) and `ArrowLeft`/`ArrowRight`; links that move forward ("View All", "Shop Now") use `ChevronRight`.
- **Admin sidebar:** modules in the constitution order: Overview · Catalogue (Products, Categories, Reviews) · Inventory · Orders · Customers (Customers, WhatsApp reminders) · Sales & Reports · Settings. A small heading (12px, sentence case) appears only for modules with more than one page; collapsed, a divider replaces it. Phones: bottom bar Overview, Products, Inventory, Orders, More.
- **Checkout email:** the Contact step asks Full name, then Email and Phone side by side (stacked on phones). Hint: "Used only for this order." Review shows it in the Contact row.

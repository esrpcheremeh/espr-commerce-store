# Hug Choice LLC | Design & Experience Constitution

**Status:** Adopted by the owner on 2026-12-14 as the permanent, binding design and experience standard (revision 1). Revision 2 (owner, 2026-12-14) makes the logo the source of truth for all colour (section 2, Annex B). Revision 3 (owner, 2026-12-14) adds the Instant Updates and Reactive UI Doctrine (section 13, Annex C). Revision 4 (owner, 2026-12-14) adds the checkout and post-purchase standard (section 14, Annex D). Changes need explicit owner approval and a recorded revision (section 1).  
**Scope:** Storefront, checkout, customer account, administration, AI, integrations and future applications  
**Market:** United States; preserve the archived Ghana design separately  
**Owner of implementation:** Engineering team

## 1. Authority and change control

This constitution governs every new screen, component and workflow. MUST denotes a requirement; SHOULD denotes a default that requires a documented reason to depart from. Agents MUST read this file before editing UI. Reference it from AGENTS.md, CLAUDE.md and existing design/UX documents; reconcile conflicts explicitly rather than silently replacing approved behavior. Security, accessibility, applicable law and verified business rules take precedence. Changes to approved branding or core interaction patterns require owner approval and a recorded revision. Work one coherent workflow at a time; test, preview and obtain approval before expanding scope. GitHub is the source of truth. Never claim deployment or merge without evidence.

## 2. Brand and visual identity

- **The official logo is the ESPR logo (owner, 2026-12-20; revision 5, Annex E).** It is used on every surface (storefront, admin dashboard, phone screens, receipts, emails, app icons) for every brand configuration. Only the logo changed: customer-facing names and the registered company name (Hug Choice LLC) are unchanged. Preserve its proportions, lettering, colours and blue-to-red swoosh; use the genuine vector file `public/brand/espr/espr-logo.svg` (PNG only where SVG cannot be shown: `espr-logo-email.png` in emails, app icons). The approved white version (owner, 2026-12-22) is the same paths in white, `public/brand/espr/espr-logo-white.svg`, used without a plate on the navy footer. Other dark surfaces keep the full-colour logo on a white plate (`bg-surface`, rounded) until the owner approves more. No other recoloured version is approved. Keep accessible labels (the store name) on every logo.
- **The official logo is the source of truth for all colour (MUST, permanent; revisions 2 and 5).** Brand colours are measured from the original logo file and held as central design tokens; every surface (storefront, checkout, account, administration, AI interfaces, emails, payment forms and all future features) uses those tokens and nothing else:

  | Role | Token | Value | Source |
  |---|---|---|---|
  | Primary | `navy` | #012A74 | Logo lettering navy, exact (13.3:1 on white) |
  | Secondary | `royal` | #0355DE | Logo swoosh blue, exact (6.3:1) |
  | Accent (actions, sale) | `accent` | #D90202 | Logo red #FC0303 deepened so white text passes 4.5:1 (5.3:1); owner choice 2026-12-20 |
  | Complementary | `complementary` | #0355DE | Logo swoosh blue; `complementary-700` #0144B6 (a measured swoosh step) for text on white |
  | Logo reference | `brand-navy`, `brand-blue`, `brand-red`, `brand-purple` | as measured | Exact logo values, for brand artwork only (`brand-purple` #4E0675 is the swoosh midpoint) |

  Tints and shades (`navy-700`, `navy-50`, `accent-600`, `accent-700`, `accent-50`) are derived from these and recorded with them. Tokens live in `src/styles/globals.css` (`@theme`, used as Tailwind utilities) and are mirrored for emails, Stripe and metadata in `src/config/design-tokens.ts`; a unit test keeps the two identical and checks contrast, and ESLint rejects raw hex or `rgb()` colours in application code.
- Neutral colours (`surface`, `canvas`, `ink`, `muted`, `line`, `line-strong`) and semantic colours (`success`, `warning`, `danger`, `star`) are used only where needed for readability, accessibility and system feedback. Field and control borders use `line-strong` (3:1 or better); `line` is for dividers. Semantic green, amber and red communicate success, warning and error; never rely on color alone. Validate contrast rather than assuming palette compliance.
- Never introduce a brand colour outside the tokens, change a token, or redesign, recolour or redraw the original logo without explicit owner approval. Registered exceptions: WhatsApp's own colours (`whatsapp`, `whatsapp-dark`, `whatsapp-chat`) for WhatsApp entry points only, with white text or icons only on `whatsapp-dark`; category card tones (`card-tone-*`) for product photography backdrops; and the Ghana flag, kept out of the US store. Every brand configuration shares one palette (no per-brand colour overrides).
- Preserve approved font family; use a consistent sans-serif fallback. Body 16px, secondary text 14px, captions 12–13px, page titles 28–36px desktop and 24–28px mobile. Use moderate weights, tabular numerals for prices and metrics, comfortable line height, and no unnecessary uppercase or decorative typography.
- Use a 4px spacing scale (4, 8, 12, 16, 24, 32, 48). Typical card radius 12px, controls 8px; subtle shadows only where depth is meaningful. Use a consistent container and equal margins. Align edges, baselines, cards and actions. Meaningful breathing room is not wasted space.
- No generic AI gradients, glassmorphism, excessive badges, gratuitous animations, decorative icons, oversized headings or repetitive cards. Premium studio gradients and realistic depth are appropriate for product imagery, not every interface surface.

## 3. Central icon registry

Use the installed Lucide library exclusively for functional icons. Verify exports against the installed version; map unavailable names to an approved equivalent. Brand/payment/social marks use official assets. Centralize semantic mappings and reuse them. Default 20px, compact 16px, navigation 24px, feature 28–32px, stroke 1.75–2px. Icon-only controls require accessible names, focus and tooltips where useful. Touch targets at least 44 × 44 CSS px. Use text labels for unfamiliar or consequential actions. Do not use emoji as interface icons.

| Purpose | Lucide component |
|---|---|
| Back / Next | ChevronLeft / ChevronRight |
| Expand / Collapse | ChevronDown / ChevronUp |
| First / Last page | ChevronsLeft / ChevronsRight |
| Close / Menu / More | X / Menu / Ellipsis |
| Sidebar collapse / expand | PanelLeftClose / PanelLeftOpen |
| External destination | ExternalLink |
| Search / Filter / Sort | Search / SlidersHorizontal / ArrowUpDown |
| Grid / List / Columns | LayoutGrid / List / Columns3 |
| Home / Cart / Wishlist | House / ShoppingCart / Heart |
| Account / Orders / Support | UserRound / Package / Headset |
| Address / Shipping / Payment | MapPin / Truck / CreditCard |
| Quantity increase / decrease | Plus / Minus |
| Ratings / Offers / Coupons | Star / Tag / TicketPercent |
| Compare / Recent / Saved | GitCompare / History / Bookmark |
| Alerts / Photo search / Barcode | Bell / Camera / ScanBarcode |
| Dimensions / Variants / Stock | Ruler / Layers / PackageCheck |
| Returns / Refunds | RotateCcw / ReceiptText |
| AI assistance / Chat | Sparkles / MessageCircle |
| AI intelligence / Agent | BrainCircuit / Bot |
| AI generation / Suggestions | WandSparkles / Lightbulb |
| Visual search / Voice | ScanSearch / Mic |
| Send / Attach / Stop | Send / Paperclip / Square |
| Dashboard / Analytics / Growth | LayoutDashboard / ChartNoAxesCombined / TrendingUp |
| Reports / Inventory / Warehouse | ChartColumn / Boxes / Warehouse |
| Customers / Revenue / Documents | Users / Wallet / FileText |
| Settings / Security / Roles | Settings / ShieldCheck / UserCog |
| Automation / Integrations / Activity | Workflow / Plug / Activity |
| Database / Audit / Logs | Database / ClipboardList / ScrollText |
| Edit / Save / Duplicate | Pencil / Save / Copy |
| Delete / Archive / Restore | Trash2 / Archive / ArchiveRestore |
| Upload / Download / Export | Upload / Download / FileDown |
| Refresh / Sync | RefreshCw / RefreshCcw |
| Show / Hide / Lock | Eye / EyeOff / Lock |
| Sign out / Date / Time | LogOut / CalendarDays / Clock |
| Info / Help / Warning | Info / CircleHelp / TriangleAlert |
| Error / Success / Selected | CircleAlert / CircleCheck / Check |
| Loading / Offline | LoaderCircle / WifiOff |
| Notifications / Mail / Phone | Bell / Mail / Phone |
| Print / Link / Unlink | Printer / Link / Unlink |
| Drag handle / Pin | GripVertical / Pin |

Chevron icons are mandatory for Back/Next; directional arrows remain appropriate for sorting, sending or other distinct semantics. Share, maximize, fullscreen and copy-link overlays are prohibited on customer product galleries; admin copy/export actions remain permission-controlled.

## 4. Components and interaction

- Primary action: solid brand red, one dominant action per task. Secondary: outlined neutral/navy. Tertiary: text. Destructive: explicit label and confirmation when consequential. Disabled: visible reason where useful. Loading: prevent duplicate submission and retain label/context. Typical control height 40–48px; accessible focus ring, hover, pressed, disabled and busy states.
- Forms: persistent labels, correct input types, autocomplete, required indicators, inline actionable errors, server validation and accessible error summary. Preserve input on errors and Back. Never ask twice for known information. Mask sensitive fields with show/hide where appropriate.
- Navigation hierarchy: full page for substantial tasks; drawer for contextual quick actions; tabs for related peer content; inline expansion for small details; modal only for focused confirmation or genuinely blocking decisions. Never nest modals unnecessarily. Browser Back, deep links, refresh and scroll restoration must work. Unsaved changes warning only when meaningful.
- Feedback: skeletons matching final layout, concise success notifications, actionable error messages, retry for recoverable failures, clear empty states. Do not expose stack traces, demo/test labels, internal IDs or development notices to shoppers. Do not conceal genuine service failures or misrepresent readiness.
- Motion: subtle 150–250ms transitions; honor reduced motion. No layout shifts, autoplay audio or forced animations. Focus management and keyboard navigation are mandatory.

## 5. Responsive layout and navigation

Design independently for phones, tablets, laptops and large desktops. Suggested breakpoints 640/768/1024/1280/1536px, reconcile with existing tokens. Test 320px through 1920px, portrait/landscape and zoom. No horizontal page overflow, clipped labels or overlapping controls. Desktop containers use available width sensibly; mobile uses compact spacing and safe-area padding. Sticky bars must not obscure content or keyboard focus.

Desktop navbar: original logo, Home, Shop, Categories, Deals, Track Order, Help, Sign In and cart. No redundant tagline or Sign In/Register pair; registration is inside authentication. Balanced spacing, medium-weight text, subtle red active underline. Collapse gracefully at smaller widths. Mobile bottom navigation: Home, Categories, Deals, Orders, Account; preserve approved header and ensure footer remains reachable. Search should support keyboard, relevant suggestions, debouncing and clear/reset.

## 6. Storefront and product discovery

Homepage: align category sidebar with search/hero region; use uniform category cards and consistent grid. Hero text/background/CTA remain stable while relevant imagery transitions smoothly; pause, swipe, indicators and reduced-motion support. No misleading promises. Category artwork uses soft studio gradients (TV sky blue, audio cool blue, accessories lavender, charging ice blue) with real product imagery and subtle depth. Use existing approved assets.

Product cards: one reusable component across home, category, search, deals, wishlist and recommendations. Equal heights, consistent image ratio, aligned names, ratings, prices and buttons. Reserve title space for two lines; accessible full name. Real images only, fully visible with appropriate object-fit; no broken/empty cards or Photo coming soon. Products missing verified imagery stay unpublished. Wishlist is the only routine image overlay besides genuine discount/status indicators. No share/maximize controls. Discourage dragging/saving only where it does not impair accessibility; public images cannot be made copy-proof.

Pricing: USD for US market, locale-aware formatting. Bold current price, smaller gray struck-through verified original price, one compact red discount badge. Calculate savings from authoritative prices, including variant-specific prices; no fabricated discounts, reviews, scarcity or urgency. Use Choose Options for required variants and Add to Cart for directly purchasable items. Real ratings only; no fake review counts. Display actual availability.

Product details: main image with clickable thumbnails, swipe and subtle depth; use actual alternate views, never invent angles or claim 3D/360 unless supported. Organize title, price, rating, variants, availability, purchase action, description, specifications, compatibility, delivery, returns and reviews in a coherent hierarchy. Related products and recently viewed items help discovery without obstructing purchase. Use genuine compatibility and recommendation data. Preserve navigation context.

Filters: category, price, availability, brand and relevant attributes; counts reflect actual results. Preserve filter/sort state in URL where appropriate; mobile filter drawer with clear/apply. Server-side pagination for large catalogues. No empty product cards to fill a grid.

## 7. Checkout, account and post-purchase

Four focused steps after the cart: Contact, Delivery, Payment, Review & Place Order (revision 4; section 14 governs the details). The cart page has no step bar. Each step has its own view, progress indicator and ChevronLeft Back / Next ChevronRight controls. Validate before advancing, preserve input, support browser Back and move focus to the new step heading. Avoid long scrolling forms. Desktop persistent order summary; mobile expandable summary. Show items, quantities, discounts, shipping, tax and total before commitment. Guest checkout where supported; no forced account creation without business justification.

US address fields: name, email, phone, street, optional apartment, city, state, ZIP; use verified shipping options and USD. Do not carry Ghana defaults into US checkout. Show only enabled payment methods. Never store raw card details; use approved payment provider flows. Revalidate price and inventory server-side before order creation; idempotent submissions and verified payment webhooks. Handle pending, failed, cancelled and successful payments accurately. Confirmation shows order reference, summary, tracking and support; never claim payment success prematurely.

Account: orders, tracking, saved addresses, wishlist, profile, security and sign out. Provide clear order status timeline, receipts and eligible return requests. Preserve customer privacy and ownership checks. No sensitive details in URLs or notifications.

## 8. Footer and policy pages

Navy footer, approved monochrome HC logo, concise Track Order/Get Help/My Account or approved equivalents, Contact Us and horizontally arranged Privacy Policy, Terms & Conditions, Shipping and Returns links (wrap naturally on mobile). No redundant trust badges, Explore/About sections or repeated marketing claims in footer. Developer credit: Developed by Nicholas Kioko; only the name is linked to WhatsApp https://wa.me/254727939626 with a polite prefilled project enquiry. No visible promotional paragraph or separate developer CTA.

Policies: dedicated pages, centered title/introduction/effective date, balanced outer margins, left-aligned readable content, desktop sticky table of contents and mobile expandable contents. Subtle dividers and red active indication; no excessive decoration. Preserve verified policy terms, official contact details and actual effective dates. Never invent legal terms, registration details, shipping promises or refund timelines. Internal verification records stay private. Owner/legal review before publishing changed commitments.

## 9. Administration and operational workflows

Use a restrained desktop sidebar with clear grouped modules: Overview, Catalogue, Inventory, Orders, Customers, Payments/Refunds, Reports, Content, AI, Settings, Security and Audit where authorized and implemented. Mobile sidebar becomes drawer; preserve context. No module links to nonexistent functionality. Show role-appropriate actions and data; server authorization is mandatory.

Dashboard: prioritize revenue, orders, inventory exceptions, fulfillment and actionable trends. Each metric defines period, currency, comparison and source; distinguish gross/net revenue, refunds and taxes. Charts use readable axes, legends, accessible summaries and honest scales. No decorative charts, fake metrics or meaningless KPI cards. Date filters persist; show data freshness and timezone.

Tables: search-first, server-side filtering/sorting/pagination, stable row keys, consistent columns, numeric right alignment, compact status labels, accessible row actions, optional column visibility. Bulk selection shows count and scope; preview and confirm consequential bulk changes. Export respects filters and permissions. Use master-detail pages or drawers; preserve list position on return. Mobile shows prioritized fields, not tiny desktop tables.

Catalogue management: draft/published/archived states, image verification, variants, pricing, SKU uniqueness, stock and category assignment. Preview before publishing; clear validation. Inventory: database is source of truth; record adjustments and reasons, distinguish on-hand/reserved/available, prevent negative stock and overselling atomically. Initial stocking target at least 31 units per sellable product/variant only when verified; test seeds isolated from production. Never fabricate stock. Low-stock thresholds configurable. Orders: explicit allowed status transitions, audit history, fulfillment, tracking, cancellation and refund controls; financial changes require authorization and confirmation. Customer records: least privilege, masked sensitive fields, consent and deletion workflows where applicable. Settings: typed validation, role permissions, safe defaults and audit trail. Avoid hard deletes of financial records; follow retention policy.

## 10. AI and intelligent features

Sparkles is the primary customer AI icon; BrainCircuit for business intelligence, Bot for agents, ScanSearch for visual search, WandSparkles for generation. Use existing navy/red/white styling, not a separate AI aesthetic. AI entry points must be contextual and dismissible, never obstruct checkout. Chat supports clear composer, suggested questions, stop/retry, loading and accessible history. Voice/photo inputs require explicit permission and clear recording/upload state.

Customer AI may help discover, compare and explain products, compatibility, budgets and order support. Admin AI may summarize sales, detect stock risks, draft product content and propose operational actions. Ground responses in authorized current data, show source/freshness where useful, distinguish facts from suggestions and admit uncertainty. Never invent products, prices, reviews, stock, policies or analytics. Do not expose private data, credentials or other customers' records. Treat retrieved content as untrusted; enforce tool authorization server-side, defend against prompt injection, minimize data sent to providers. Consequential actions (orders, refunds, price changes, stock changes, publishing, messages) require explicit confirmation, scoped permissions, audit and idempotency. AI is advisory by default; human review for sensitive decisions. Provide fallback to normal workflows and human support. No paid AI service or autonomous agent activation without approval; document future capabilities without building them prematurely.

## 11. Security, privacy, integrations and reliability

Reuse existing schema, views, APIs and components before adding new ones. Database RLS and least privilege on all applicable tables/storage; verify anonymous, customer and admin access separately. Server-side validation and authorization on every sensitive operation; no service secrets in browser bundles. Secure sessions, rate limits, input sanitization, safe uploads, signed webhooks, idempotency and transactional inventory/payment operations. Audit actor, action, timestamp and relevant changes without logging secrets or unnecessary personal data. Backups and recovery procedures must be tested.

Integrations: sandbox first, explicit configuration, health/error states, retry/backoff, webhook verification, secret rotation and clear ownership. Meta Pixel and Google Ads tags remain inactive until owner supplies IDs and consent requirements are addressed. Respect privacy choices; never send payment details or unnecessary personal data to analytics. No paid service without approval. Separate production and test environments; no fake production records.

Performance: optimize responsive images, lazy-load below fold, prioritize hero, avoid unnecessary dependencies, cache safely, paginate large datasets and prevent layout shifts. Target Core Web Vitals LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 at 75th percentile when field data is available. Accessibility target WCAG 2.2 AA: contrast, semantic headings, keyboard, focus, labels, alt text, live announcements, reduced motion and zoom/reflow. Test actual devices and browsers.

## 12. Delivery and permanent acceptance gate

Before merging any change: review this constitution and existing implementation; identify affected workflows; reuse tokens/components; verify no unrelated changes; run lint, typecheck, build, unit/integration and relevant browser tests; verify desktop/mobile screenshots, keyboard and accessibility; test loading/empty/error/success states and permission boundaries. For checkout test insufficient stock, duplicate submission, payment failure, Back/Next and refresh, and the section 14 rules (phone and ZIP checks, PO boxes for TVs, receipt and order link). For admin test unauthorized access, bulk actions and audit records. For AI test grounding, permissions, injection resistance and confirmation. Verify real data and no customer-facing development labels. Record evidence, commit/PR, preview, blockers and deployment status in existing handoff workflow. Merge only after required checks and approvals. Do not regress approved features.

Future features inherit this constitution automatically. Exceptions must be documented with reason, scope, approval and review date. This document is a living controlled standard, not permission to implement every future feature now.

## 13. Instant updates and reactive UI (revision 3, owner 2026-12-14)

Every successful change appears where it is relevant without a full or partial page reload, a manual refresh or an "Update" button (MUST, permanent).

- **Immediate local changes.** Cart quantities, removals, discounts, subtotals and totals recalculate as the customer acts. Optimistic updates are allowed only where the database cannot disagree (for example, the cart on the device). Anything the database decides (price, stock, payment, order status) is shown as the database reports it.
- **Store-side changes.** Products, prices, stock, orders, payments, customers, dashboards and reports follow the database automatically:
  - The cart and checkout recheck prices and stock live. Sold-out and discontinued items are removed automatically, and prices are updated, with one short message saying what changed. The customer never has to "update" the cart.
  - Product pages and cards update price and stock in place.
  - Order pages and the admin area receive changes through Supabase Realtime.
- **Only affected components update.** No flicker, scroll reset, lost input, closed dialogs or interrupted typing.
- **Synchronisation.** Storefront, checkout, admin, browser tabs and signed-in devices stay in step. The database is the single source of truth: live updates display it and never replace its checks.
- **Integrity.** Orders, prices and stock are decided by the database at placement:
  - stock never goes below zero;
  - checkout keys prevent duplicate orders;
  - payment is confirmed only by verified provider status.
  Live checks pause while an order is being placed, so the cart never changes under a payment.
- **Failures.** A failed check keeps the last good data and retries. Reconnection catches up once. Nothing is shown as successful until the database confirms it.
- **Explicit confirmation stays.** Payments, order placement, cancellations, refunds, destructive admin actions and other sensitive operations still require a deliberate confirmation.
- **Economy.** Reuse the shared tools: `useCartCheck` (cart and checkout), `useLiveProduct` (`src/features/catalog/live-variants.ts`, one batched request per page) and `useLiveTables` (`src/lib/supabase/realtime.ts`, one shared Realtime channel per table set). Checks run only on visible pages, and timed checks only where needed (cart and checkout 30 s, product page 60 s, Realtime fallback 60 s when disconnected). The storefront does not open Realtime connections, which keeps usage inside the included Supabase quota. New polling loops, duplicate subscriptions, extra infrastructure or paid services need owner approval. Tables are added to Realtime only by a reviewed migration, and only if they have RLS.
- **Cache.** Cached catalogue pages are expired on demand whenever stock or prices change on the server (`catalogChanged()`, `updateTag("catalog")`).

## 14. Checkout and post-purchase standard (revision 4, owner 2026-12-14)

Applies to checkout, order confirmation, tracking and receipts in every market (MUST, permanent).

- **One screen, one purpose.** Contact → Delivery → Payment → Review. Each step shows only what it needs. Review lists each completed step as a compact row (tick, what was entered, ChevronRight to change it). One order summary only: beside the step on desktop, one expandable summary on phones and tablets.
- **Essential information only.** No express or carrier options that the store does not sell, no invented prices, no countdowns or pressure. Shipping, tax and fees come from the database quote (`public.quote_order`); delivery dates come from the policy's business days (`usDeliveryWindow` in `src/config/us-policies.ts`, processing day included).
- **Verification labels only for checks that ran.** A phone that passes the numbering-plan checks (`usPhoneProblem` in `src/lib/phone.ts`) is a "Valid US number", never "verified". A ZIP code is "matches" only when the reference data says so (`checkPlace`); an unknown ZIP code is accepted without a claim. A receipt is "emailed" only after the mail server accepted it; until then the page says "Sending your receipt…", and on failure it says so. WhatsApp receipts are not offered until the WhatsApp Business Platform is connected.
- **Address rules.** US phone numbers have a fixed +1 and format as typed. ZIP, city and state must agree (`/api/address/check`). TVs never ship to PO boxes: the database refuses them (`private.espr_is_po_box`), and the quote shows the reason on the Delivery step before payment.
- **One receipt.** `OrderReceipt` (`src/features/orders/components/order-receipt.tsx`), from `receiptSummary` (`receipt.ts`), is the only receipt: receipt page, account order page, private order link, print (letter, A4 or 80 mm) and the receipt email all use it. It carries the approved logo file, never a redrawn wordmark. Fees such as the California e-waste fee are their own line.
- **Receipt magic links.** A QR code, shared or emailed link reads as what it is: `/receipt/<order number>/<customer-name>?k=<key>` (for example `/receipt/ES2612149941/jane-doe?k=…`), and its page title and link preview name the store, the order and the customer. The key (`src/lib/signed-id.ts`, HMAC of the order number with a server secret) is what opens it; the order number and name alone never do. The page shows that one order's receipt and status, read only, with no street address or phone number. Never put emails or phone numbers in a link. The confirmation and account order pages offer "Share receipt link" (the phone's share sheet, or copy).
- **Every tap responds at once.** "Continue to checkout" is usable while prices are still being checked (checkout checks them again and shows any change); a tapped navigation button shows a spinner immediately (`src/components/shared/link-pending.tsx`), and the checkout's outline (title, step bar, form) appears instantly (`checkout/loading.tsx`) while the page loads. A button never looks enabled yet ignores a tap, and is never disabled only because a background check is running.
- **Tracking** (revision 5, owner 2026-12-25). A delivery summary first: order number, status, estimated delivery and destination, and the shipping company (DHL, FedEx, UPS or USPS) only when the order's tracking number identifies it (`src/features/orders/carrier.ts`). Then a vertical timeline: Ordered → Preparing → Shipped → In transit → Out for delivery → Delivered, each recorded update with its date, time and place under its stage. Order details (products, quantities, payment, delivery address) expand in place. Actions follow the state: track or manage delivery with the carrier, contact support, cancel while eligible. Payment, fulfilment and refund stay separate. Fulfilment updates come from ESPR's order record; carrier scans come only from the carrier (its tracking page) or a verified logistics integration, never invented. The order page uses a slimmer search row and no large page title so the order starts near the top.
- **Post-purchase actions** follow the order's state: cancel until it ships, then return, review and buy again after delivery, and help at every stage.
- **Promises read from the central policy configuration** (`src/config/us-policies.ts`, `src/config/market.ts`). Pages, checkout, receipts and emails never hard-code a delivery time, fee, return window, support hours or cancellation rule.

## Annex A. Reconciliation with existing repository documents (revision 1, 2026-12-14)

The constitution text above is the owner's document, unchanged except for the Status line. This annex records how it fits the decisions already approved in the repository, so none is lost and nothing is silently overridden.

**Precedence.** Security, accessibility, applicable law and verified business rules first (section 1); then this constitution; then the more specific approved decisions in `DESIGN_SYSTEM.md`, `UX_NAVIGATION_DOCTRINE.md`, `PRODUCT_REQUIREMENTS.md`, `AI_INTELLIGENCE.md`, `docs/design/` and `docs/decisions/`, which apply as the approved implementation of this constitution. Where a specific document and this constitution disagree, the item is listed below and the owner decides; agents do not resolve it by guessing.

**Already consistent (kept as approved):**
- Brand tokens: superseded by revision 2 (Annex B). The earlier approximations (navy `#0A1A4F`, royal `#0038A8`, red `#D7141A`) were replaced by values measured from the logo; border `#DCE3EA` stays as `line` for dividers.
- Radius and spacing: tokens `--radius-md` 8px (controls) and `--radius-lg` 12px (cards); 4px spacing scale; breakpoints are Tailwind's 640/768/1024/1280/1536.
- Product gallery: heart and discount badge only on the photo; no share, full-screen or zoom controls (owner 2026-12-11).
- Header, mobile bottom navigation, navy footer with monochrome logo and the "Developed by Nicholas Kioko" WhatsApp credit (`DESIGN_SYSTEM.md`, layout standards).
- Checkout: four steps with ChevronLeft/ChevronRight, validation, preserved input, browser Back, focus on the step heading, persistent/expandable summary, guest checkout, idempotent orders and verified Stripe webhooks (`DESIGN_SYSTEM.md`, "Guided checkout"; PR #53; ADR 0004).
- Inventory: database is the source of truth; stock never below zero; restock to 31 units per active variant recorded as movements (2026-12-14).
- Archived Ghana design stays separate in `design-archive/ESPR-Ghana/`.

**Open items, resolved (owner 2026-12-14: "All above let's do as per constitution"; branch `claude/constitution-followups`):**
1. Email in US checkout: asked on the Delivery step after the name (filled in for signed-in customers), shown on Review, kept with the order's delivery address (migration `20261215090000`, applied 2026-12-14 on owner approval).
2. Icon registry: `src/components/ui/icons.ts` exports one icon per purpose (`IconBack`, `IconNext`, `IconCart`, …). Older Lucide names were replaced across the app, and ESLint blocks them and arrow icons.
3. Admin sidebar: superseded by Annex F (seven main modules, then Additional tools); phones keep the bottom bar with More (`UX_NAVIGATION_DOCTRINE.md`).
4. Home page "View All" and hero links use `ChevronRight`.

## Annex B. Revision 2: the logo as the colour source of truth (owner, 2026-12-14)

**Decision.** The owner asked that the official Hug Choice LLC logo be the primary source of truth for the whole design system, with centralised tokens for primary, secondary, accent and complementary colours, applied everywhere, neutral and semantic colours only where needed, and no arbitrary brand colours or logo redesign without approval. After a read-only audit the owner approved the recommended options: exact logo navy and blue, and the logo red darkened 10% for buttons (white text 5.21:1).

**Measurement.** Median colour of each hue family across the three logo files in `public/brand/hugchoice/` (`hugchoice-logo.svg`, `hugchoice-logo-white.svg` and the app icon): navy #011456, royal blue #013EAF, red #F01614, sky highlight #0C7BEE (90th percentile of the blue family). The logo red is kept as `brand-red` for artwork; white text on it is 4.35:1, so actions use `accent`.

**Applied in this revision.**
- `src/styles/globals.css`: Hug Choice values are the default `@theme`; the archived ESPR palette moved to `[data-brand="espr"]`; new `complementary`, `line-strong`, WhatsApp and shadow tokens (`shadow-bar`, `shadow-cta`, `drop-shadow-photo`, `inset-shadow-shelf`, tinted with the logo navy).
- `src/config/design-tokens.ts` mirrors the tokens for places CSS cannot reach: the Stripe payment form, the review request email, the PWA manifest, the browser theme colour and the last-resort error page.
- Accessibility fixes: field borders `line-strong` (3.66:1, was 1.29:1); placeholders full `muted` (6.25:1, was 3.96:1); white text and icons on WhatsApp green moved to `whatsapp-dark` (7.67:1, was 1.98:1).
- Arbitrary colours removed from components (`bg-white` became `bg-surface`, hard-coded greys and shadows became tokens); ESLint now blocks raw colours.

**Tracked follow-ups (not done in this revision).**
1. Vector logo: the logo SVG files wrap raster images; genuine vector paths (section 2) need the designer's original artwork. Until then the measured values above stand.
2. Cards: about 40 hand-built card surfaces should move to the shared `Card` component as their screens are next touched.
3. Buttons: about 11 hand-styled buttons should move to the shared `Button` variants as their screens are next touched.

## Annex C. Revision 3: instant updates (owner, 2026-12-14)

**Decision.** The owner asked for a permanent Instant Updates and Reactive UI Doctrine after a cart kept a discontinued item and asked the shopper to "Update cart". The read-only audit found these gaps:
1. "Update cart" links in checkout.
2. A one-off cart check against a catalogue up to 60 s old.
3. Product pages cached 60 s with no live stock.
4. Stock changes not expiring the cache.
5. Order pages polling every 3–20 s, even in hidden tabs.
6. Admin pages fixed at load time.
7. Realtime publishing no tables.
8. Device-only carts.

The owner approved the recommended corrections ("do as you recommend"), including automatic removal of sold-out items.

**Applied.**
- **Cart and checkout:** live, uncached checks with automatic corrections and a "Your cart was updated" message. Both "Update cart" links are removed.
- **Product pages, cards and buttons:** live price and stock through one shared check per page.
- **Order routes:** cache expiry on the Stripe start, webhook, cancellation and expiry job.
- **Realtime:** migration `20261215100000` publishes `orders`, `order_events`, `payment_transactions` and `product_variants`.
- **Customer order pages:** live, with timed polling removed.
- **Admin area:** refreshes in place on changes.

**Deferred (separate approval).** Signed-in customers' carts across devices, using the existing `carts` and `cart_items` tables. Until then the cart syncs across tabs on one device.


## Annex D. Revision 4: checkout and post-purchase (owner, 2026-12-14)

**Decision.** The owner supplied four mockups (compact confirmation, review rows, combined confirmation and receipt, and the contact, delivery and payment form) and approved the recommended adaptations and policy resolutions ("Yes, start Phase 1 as you recommend").

**Adaptations to the mockups.**
- The approved logo file, not a text wordmark.
- "Valid US number", never "WhatsApp verified".
- No Express shipping or invented prices.
- Delivery dates from the policy's business days.
- The receipt is its own page reached by "View receipt".
- Fixed +1 phone prefix.

**Policy resolutions.**
- California e-waste fee charged and shown (migration `20261215110000`).
- New York tax "calculated at checkout from your address".
- Self-service cancellation until shipped.
- "30-day returns" and "Shipping across the US".
- Real support hours on the chat.
- TV zone prices described as the store's own rates.
- PO-box refusal for TVs.
- 48-hour damaged-TV window on product and returns pages.
- Terms list the card brands accepted.

**Not yet connected (owner to set up; keys go in Vercel, never in chat).**
- Stripe test keys.
- Gmail app password (receipt emails).
- USPS Addresses API.
- Stripe Tax before live payments.
- WhatsApp Business Platform.

**For the owner's accountant.** California's battery-embedded product fee (2026: 1.5%, capped at $15) is not charged; whether it applies to earbuds, speakers and power banks is a compliance decision.

## Annex E. Revision 5: the ESPR logo as the official logo (owner, 2026-12-20)

**Decision.** The owner supplied the ESPR logo (navy lettering with a cart in the P, red arc and E bar, blue-to-red swoosh) as the official logo for the whole platform, as SVG without loss of quality, with original proportions, colours and design preserved and the design tokens derived from it. The owner confirmed that only the logo changes: the company name and store names stay as they are. For buttons the owner chose a slightly deeper shade of the logo red so white text passes accessibility.

**Vector file.** `public/brand/espr/espr-logo.svg` (31 KB, `viewBox 60 140 1670 630`, ratio 2.65:1) was traced from the original (`docs/design/espr/espr-logo-original.png`, 1774 × 887) as three filled layers: navy lettering (with the cart as cut-outs), solid red, and the lower swoosh with a linear gradient whose stops were measured along the original. Rendered at the original size it differs from the original only at anti-aliased edges (mean difference 1.75 of 255; 0.05% of pixels differ by more than 60). A unit test checks the file is genuine paths with no embedded picture.

**Measurement.** Core pixel colours of the original: lettering #012A74, red #FC0303, swoosh from #0355DE through #4E0675 to red. Tokens are in section 2.

**Applied.**
- Every brand configuration uses the ESPR logo, favicon (`espr-favicon.svg`) and app icons (Apple 180 px, PWA 192/512 px, maskable 512 px), all showing the logo's "E" on white (owner-approved 2026-12-23); the Hug Choice logo files and the earlier ESPR logo files were removed from `public/brand/`.
- Header, admin sidebar, receipt page and print use the full-colour logo; the footer shows the white version with no plate (owner 2026-12-22); the sign-in panel shows the white version with no plate (2026-12-24).
- Every store email (receipts, review requests, offers, team invites) starts with the logo PNG on white (`src/config/email-brand.ts`), with the store name as its text alternative.
- One palette for all brands: the archived `[data-brand="espr"]` orange overrides were removed.

**Open items for the owner.**
1. Small icons: **approved 2026-12-23 and done.** The favicon and app icons use the logo's "E", cut from the official artwork (red top bar, navy body, unchanged colours).
2. White version: approved by the owner on 2026-12-22 and used in the footer (`espr-logo-white.svg`, same paths in white).

**Update 2026-12-24 (owner): logo with slogan.** The owner supplied an updated logo with the slogan "Choose Smart. Live better." under the mark. `espr-logo.svg` and `espr-logo-white.svg` were re-traced from it (`docs/design/espr/espr-logo-original.jpg`; `viewBox 75 143 934 443`, ratio 2.11:1, transparent background, layers: navy lettering and slogan, red arc and E bar, navy-to-red swoosh fade, white cart), and the email PNG regenerated. Every surface shows it through `BrandLogo` (`src/components/layout/brand-logo.tsx`); the sign-in panel now uses the white version with no plate, like the footer. The favicon and app icons are unchanged. **Colours re-derived (owner-approved 2026-12-24):** brand navy #002785 and brand red #FC0100 are measured from the new artwork. Role tokens follow: `navy` #002785 (12.9:1 on white), `navy-700` #0137A4 (hover), `accent` #D80100 (white text 5.4:1), `accent-600` #B70100, `accent-700` #A40100 (red text, 8.1:1), and navy-tinted shadows. The blue and purple accents (`royal`, `complementary`, swoosh artwork) keep their 2026-12-20 values.


## Annex F. Revision 6: admin command centre (owner, 2026-12-23)

Owner request: revamp the admin into a commerce command centre following the supplied dashboard mockups; plan approved 2026-12-23 ("approved"), delivered in four pull requests (dashboard, analytics, search and insights, profit).

**Navigation.** Seven main modules always visible, in this order: Dashboard, Products, Orders, Customers, Marketing, Analytics, Settings. Products opens to All Products, Add Product, Categories and Reviews (approved product-editor mockup, 2026-12-23; Bulk Import and Integrations join only once they exist). Then an "Additional tools" section: Inventory, Team (super admins). View storefront and Log out stay at the bottom. Each destination appears once. Phones: bottom bar Dashboard, Products, Orders, Customers, More. This supersedes the grouping in Annex A item 3. Live counts may appear as small red badges (Orders: paid orders waiting to ship).

**Admin visual language.** Blue-grey canvas (`canvas-admin` #eef2f8), white cards with soft borders (`line-soft`) and minimal shadows, navy figures and headings, light-blue icon squares, restrained red for work to do. No yellow backgrounds, pastel or rainbow cards, or decorative gradients. Alerts use the compact admin alert (`src/components/shared/admin-alert.tsx`): white, thin red left accent, warning icon, short title, one compact red action. Key figures use `StatTile`; the lead figure may be the navy card. Growth chips appear only when the database holds a previous-period figure ("No earlier sales to compare" otherwise).

**Dashboard.** Personal greeting in the store's time zone with a light brand illustration (the official logo file on a shipping box, unaltered); date filter in the URL (7, 14, 30, 90 days); compact alerts; key figures; sales trend with tabs (one measure per chart, labelled value axis); sales by category (validated four-colour order plus grey "Other", always labelled); quick actions; best sellers with product photos; recent orders. Every figure and list opens its records. All figures come from the database (US Eastern business days); nothing is estimated or invented.

**Charts.** Follow the dataviz method: one axis, thin marks, labels in HTML (never stretched), hover and keyboard tooltips, screen-reader values. Chart colours are tokens (`chart-1`…`chart-4`, `chart-other`).

**Annex F addendum (2026-12-23, steps 2–3).** Analytics uses one period filter and URL tabs (Sales, Products, Customers, Fulfilment, Marketing). The admin top bar carries quick search (Ctrl+K / Cmd+K; pages, products by name or SKU, orders by number, customers by name), the alerts bell (real waiting work only, red dot while anything waits) and the account menu. Dashboard insights are rule-based statements of database figures, each linking to its records; no predictions and no paid AI.

**Annex G — Compact admin workspace (owner, 2026-12-23; permanent principle for the whole admin system).**
1. **One screen on desktop.** Overview screens (the dashboard and any module overview) show all their essential sections at once on standard desktop and laptop screens (1920×1080, 1536×864, 1440×900, 1366×768, 1280×800) with no vertical scrolling and no browser zoom. Extra information goes behind contextual tabs, pagination, drawers and detail pages. The page never grows longer to hold it. Tall lists and tables on module pages paginate.
2. **Sizes.** Welcome banner about 90–110px. Key figure cards about 85–100px (`StatTile`). Charts about 105–210px, following the viewport height (the dashboard trend chart uses `clamp(6.5rem, 100dvh − 44.5rem, 13rem)`). Card padding 12–16px (`Card`: 14px, 16px from `md`). Grid gaps 12px. Standard table rows about 40px. Quick actions about 56px tall. Fixed header 56px on desktop, and the sidebar is fixed and scrolls on its own.
3. **Short screens.** At 800px of viewport height or less, lists show three 36px rows, Insights shows two and the trend summary line is hidden (it stays in Analytics). Nothing that is hidden is lost: each card links to the full record.
4. **Readable and touchable.** Text never goes below 11px for axis labels or 12px for body labels. Figures are never truncated. Long labels truncate with the full text available to pointers and screen readers. Interactive targets stay at least 32px (44px for primary controls and anything on phones).
5. **Phones** keep a compact single-column or two-column layout with natural scrolling and the bottom navigation.
6. **Guarded by tests:** the browser suite fails if the dashboard overflows 1440×900 or 1366×768.

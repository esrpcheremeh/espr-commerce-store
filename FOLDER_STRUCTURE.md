# ESPR — Repository Architecture and File Organization Constitution
Version 1.2 | Proposed structural baseline | Ghana commerce platform

## 1. Authority and scope
This document is mandatory for all contributors and agents, regardless of tool. Read it with AGENTS.md, SYSTEM_DOCTRINE.md, HUG_CHOICE_DESIGN_CONSTITUTION.md and the relevant domain documents before editing. The approved repository is `esrpcheremeh/espr-commerce-store`. This is a proposed target layout, not a claim about existing files. Inspect the actual repository first. The application stack remains pending approval; the concrete tree below assumes a TypeScript modular web application using Next.js App Router, Supabase and Vercel. If another framework is approved, record an equivalent mapping in an architecture decision before scaffolding. Never create two competing layouts.

## 2. Canonical target tree
Legend: root constitution files are required now; application folders are created only when their approved functionality is implemented. Future modules are reserved names, not instructions to scaffold empty directories. Bracketed route segments and parenthesized route groups are Next.js conventions. File names shown are examples of ownership, not mandatory empty files.

```text
espr-commerce-store/
├── AGENTS.md
├── CLAUDE.md
├── README.md
├── DESIGN_SYSTEM.md
├── HUG_CHOICE_DESIGN_CONSTITUTION.md   # binding design and experience standard (owner-adopted 2026-12-14)
├── SYSTEM_DOCTRINE.md
├── DATABASE_ARCHITECTURE.md
├── DATABASE_REGISTRY.md
├── PRODUCT_REQUIREMENTS.md
├── UX_NAVIGATION_DOCTRINE.md
├── AI_INTELLIGENCE.md
├── DEPLOYMENT.md
├── FOLDER_STRUCTURE.md
├── .gitignore
├── .env.example
├── package.json
├── package-lock.json                 # if npm approved; exactly one lockfile
├── tsconfig.json
├── next.config.ts                    # framework-dependent
├── eslint.config.mjs
├── .github/
│   └── workflows/                    # CI, approved release gates
├── docs/
│   ├── decisions/                    # numbered architecture decisions (ADRs)
│   ├── contracts/                    # API, webhook and domain contracts
│   ├── runbooks/                     # operations, incidents, recovery
│   ├── handoffs/                     # agent continuation records when needed
│   └── design/                       # approved references, asset provenance
├── public/
│   ├── brand/                        # approved SVG logos and favicons
│   ├── icons/                        # static public icons
│   └── images/                       # approved static marketing images only
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── (storefront)/
│   │   │   ├── page.tsx
│   │   │   ├── products/[slug]/page.tsx
│   │   │   ├── categories/[slug]/page.tsx
│   │   │   ├── search/page.tsx
│   │   │   ├── cart/page.tsx
│   │   │   ├── checkout/page.tsx
│   │   │   └── track/page.tsx
│   │   ├── (auth)/login/page.tsx
│   │   ├── account/
│   │   │   ├── orders/[id]/page.tsx
│   │   │   ├── addresses/page.tsx
│   │   │   └── profile/page.tsx
│   │   ├── admin/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx              # overview
│   │   │   ├── products/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── new/page.tsx
│   │   │   │   └── [id]/edit/page.tsx
│   │   │   ├── inventory/page.tsx
│   │   │   ├── orders/[id]/page.tsx
│   │   │   ├── orders/page.tsx
│   │   │   ├── customers/page.tsx
│   │   │   ├── reports/page.tsx
│   │   │   ├── deliveries/page.tsx
│   │   │   ├── team/page.tsx
│   │   │   ├── settings/page.tsx
│   │   │   └── ai-insights/page.tsx  # future, approval required
│   │   └── api/
│   │       ├── webhooks/payments/[provider]/route.ts
│   │       └── receipts/[id]/route.ts
│   ├── features/
│   │   ├── auth/
│   │   ├── catalog/
│   │   ├── inventory/
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── orders/
│   │   ├── payments/
│   │   ├── fulfillment/
│   │   ├── receipts/
│   │   ├── customers/
│   │   ├── team/
│   │   ├── reporting/
│   │   ├── settings/
│   │   ├── promotions/              # future
│   │   ├── expenses/                # future
│   │   └── ai-insights/             # future
│   ├── components/
│   │   ├── ui/                      # shared accessible primitives
│   │   ├── layout/                  # navigation, shell, footer
│   │   └── shared/                  # genuinely cross-domain compositions
│   ├── lib/
│   │   ├── supabase/                # browser/server clients; generated DB types
│   │   ├── money/                   # exact GHS arithmetic and formatting
│   │   ├── time/                    # UTC storage, Africa/Accra presentation
│   │   ├── validation/              # shared validation primitives
│   │   └── observability/           # redacted logs, correlation IDs
│   ├── server/
│   │   ├── auth/                    # centralized authorization enforcement
│   │   ├── integrations/            # external provider adapters, server-only
│   │   └── config/                  # validated server environment variables
│   ├── config/                      # public non-secret application settings
│   └── styles/                      # global CSS and canonical design tokens
├── supabase/
│   ├── config.toml
│   ├── migrations/                  # versioned SQL, canonical schema history
│   ├── functions/                   # approved Edge Functions only
│   │   └── _shared/                  # edge-runtime-only reusable code
│   ├── tests/                       # RLS, SQL and transaction tests
│   └── seed.sql                     # synthetic local/test data only
├── tests/
│   ├── integration/                 # cross-domain and adapter tests
│   ├── e2e/                         # browser and workflow tests
│   ├── fixtures/                    # synthetic test data
│   └── support/                     # test harnesses
└── scripts/                         # approved repeatable engineering tasks
```

## 3. Module anatomy and ownership
Each feature owns its business vocabulary, validation, UI and domain operations. Example: `src/features/catalog/{components,hooks,schemas,server,types}` plus `index.ts` as its public client-safe interface where useful. Within `server/`, use `service.ts` for orchestration and `repository.ts` for persistence only when needed. Add `*.test.ts` beside unit-tested code. Do not manufacture layers or empty files for trivial features. Keep server exports separate from browser entry points; mark server-only modules using framework-supported guards. A route renders or delegates; it does not own stock, pricing, payment or authorization logic. Shared components do not contain domain-specific queries. Provider adapters translate external protocols; feature services own business decisions. Supabase SQL owns atomic database invariants. One authoritative mutation path per operation; never implement competing checkout or webhook paths in both Vercel and Edge Functions. Choose runtime based on requirements and record the decision.

## 4. Dependency boundaries
Routes → feature public interfaces → domain services → repositories/adapters → database. Shared UI and pure utilities must not import features or routes. Cross-feature collaboration uses explicit public contracts, not deep imports into private internals. Avoid circular dependencies. Client code cannot import server-only services, credentials or privileged clients. Enforce with lint/import rules and build checks after stack approval. Use a single configured alias (proposed `@/` for `src/`). Keep framework-specific routing conventions intact. Admin routes are not security boundaries by themselves; enforce permissions on server and database. Guest tracking must use a secure scoped verification mechanism, never expose order records by guessable identifier.

## 5. Naming and placement
Directories and ordinary source files: kebab-case; React components: PascalCase exports; functions and variables: camelCase; SQL identifiers: snake_case. Respect framework-reserved filenames. Use meaningful domain names, not `misc`, `new`, `old`, `final`, `v2`, `helpers2` or duplicated generic folders. Keep one lockfile and one canonical configuration per concern. Generated database types have one canonical location; regenerate from verified schema, do not hand-edit. Product uploads and customer receipts belong in appropriately secured Supabase Storage, not Git or public assets. Never commit `.env` secrets, database dumps, real customer data, build output, dependency directories or agent credential caches. Commit only safe placeholders and approved assets. Do not add agent-specific copies of shared doctrine.

## 6. Expansion protocol
Add a feature under `src/features/<domain>` and expose only required routes. Add migrations only when existing tables/views/contracts cannot meet approved needs. Reuse existing auth, design tokens, money, inventory and audit services. Future AI, promotions, expenses, multi-location stock, POS, wholesale or native apps are not automatically approved. POS/wholesale may become new features if approved; a separate native app or monorepo requires an ADR covering package boundaries, shared contracts, CI and deployment. Do not pre-create `apps/`, `packages/` or duplicate backends. Add external integrations under the canonical adapter location. Keep Ghana/GHS/Accra defaults centralized; internationalization is a future scope decision, not a reason to hardcode country logic across files. Expansion should be additive and backwards compatible where possible.

## 7. Structural change control (mandatory)
Before any task: verify repo, branch, git status and tracked tree (`git ls-files`); read this document; locate existing routes, services, tables and tests. Reuse existing canonical owners. Routine additions inside approved folders are allowed within task scope. New top-level directories, moving/renaming/deleting established files, changing public routes, splitting modules, switching frameworks or introducing a new runtime require explicit approval and a dated ADR. Include current and proposed tree, rationale, alternatives, affected imports/routes/tests/migrations/deploy settings, compatibility and rollback plan. Do not use bulk formatting, mass renames, `git clean`, destructive resets or broad reorganizations as incidental work. Preserve unrelated changes and other agents' branches. For an approved move use tracked moves where practical, update references atomically, and verify case-sensitive paths on Linux. Never rewrite applied migrations. If actual repository differs, report the discrepancy; do not silently normalize it. Security fixes still require appropriate authorization and verification.

## 8. Verification and enforcement
Before merge, inspect `git diff --stat`, `git diff --name-status` and full relevant diff. Report all additions, deletions and moves; check for duplicate modules, broken imports, route collisions, server/client leakage and unexpected top-level paths. Run lint, typecheck, relevant unit/integration/E2E and build checks; run database tests for schema changes. Once tooling is approved, add a CI architecture check for allowed root paths and dependency boundaries; do not claim it exists until verified. CI exceptions require an approved ADR, not a disabled check. Record any intentional tree changes in this document in the same PR. If blocked, leave a handoff with branch, commit, affected files and pending checks. Never claim implementation or deployment based on this document alone.

## Lean database authority (v1.2)
Read `DATABASE_REGISTRY.md` and `DATABASE_ARCHITECTURE.md` before database work. The 15-table baseline supersedes the earlier proposed list. Reuse existing authoritative objects and secure reference views first; justify and obtain approval for additional business tables. Preserve security, financial integrity and audit evidence over numeric targets. Register all approved changes in the same migration PR; inspect live schema before any DDL.

## Implemented tree — Phase 1 (2026-12-06, ADR 0002)
Scaffolded with the approved stack: `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `postcss.config.mjs`, `vitest.config.mts`, `playwright.config.ts`, `vercel.json` (function region `dub1`); `src/{app,components/{ui,layout,shared},features/{auth,cart,catalog,checkout,customers,delivery,inventory,marketing,orders,reporting,reviews,saved,settings},lib/{money,supabase,time},server/{auth,config},config,styles}`, `src/proxy.ts`, `src/next-images.d.ts` (static image import types for CI type checks); `tests/{e2e,support}`; `docs/design/`. Route additions inside approved folders: `admin/categories`, `admin/marketing` (WhatsApp reminders, owner-approved 2026-12-07), `admin/reviews` (hide or show customer reviews, owner-approved 2026-12-11), `(storefront)/{deals,categories,help}` (owner-approved home designs, 2026-12-06), `(storefront)/products` (listing; `/search` redirects to it), `api/catalog/{search,variants,products}` (`products`: public catalogue cards by slug for "Recently viewed", 2026-12-07), `api/cron/review-requests` and `api/email/unsubscribe` plus `(storefront)/unsubscribe` (post-delivery review request emails, owner-approved 2026-12-11; the daily cron also cancels card orders left unpaid, 2026-12-14), `api/checkout/stripe` (+ `/sync`), `api/orders/cancel` and `api/webhooks/stripe` (Stripe card payments, owner-approved 2026-12-14, ADR 0004), `api/address/suggest` (US city, state and ZIP suggestions, 2026-12-14), `auth/confirm`, `(auth)/{signup,forgot-password,reset-password}` (owner request 2026-12-07), `(storefront)/{privacy,terms,shipping,returns,about,contact}` (footer and policy pages, owner-approved footer design 2026-12-06), `(storefront)/checkout` (owner-requested order-to-cash flow, 2026-12-06; orders stored in the database since migration `20261206180000`, device-only when Supabase is not configured). Feature server actions: `src/features/<domain>/actions.ts` (as `auth`). Config: `src/config/{delivery,ghana-places}.ts`, `src/config/brand.ts` (brand identity, chosen by `NEXT_PUBLIC_BRAND`) and `src/config/market.ts` (market settings, chosen by `NEXT_PUBLIC_MARKET`: `gh` default, `us` prepared), 2026-12-07; US market layer (step 2 of `docs/market-transition.md`): `src/config/us-states.ts`, `src/lib/phone.ts`, `src/features/delivery/us-address.ts`, `src/features/checkout/components/us-address-fields.tsx`, 2026-12-07. Admin team (owner 2026-12-19; workspace redesign 2026-12-20): route `admin/team`, `src/features/settings/{team-actions.ts,team-data.ts,team-email.ts,team-fixtures.ts,server/team-email-send.ts,components/{team-workspace,team-sheets}.tsx}` (`team-manager.tsx` removed). Admin invite links (owner 2026-12-19): route `(auth)/join/[token]`. Shared admin workspace pieces (owner 2026-12-20, ALL_SYSTEMS.md): `src/components/ui/{toast,menu}.tsx` (notifications and Ellipsis menus) and the `panel` side of `sheet.tsx` (bottom sheet on phones, drawer from 768px). Not created (no implementation yet): `admin/{deliveries,ai-insights}`, `supabase/functions`, `public/{icons,images}`. Design archive: top-level `design-archive/ESPR-Ghana/` (owner request 2026-12-07; permanent, read-only, excluded from type checks and lint; moved from `docs/design/espr-ghana/`). Hug Choice LLC brand guide (history): `docs/design/hugchoice/`. Official ESPR logo (owner 2026-12-20; with the slogan from 2026-12-24): `public/brand/espr/` (main and white logo SVGs, email PNG, favicon, app icons), named only in `src/config/brand.ts`; originals `docs/design/espr/` (`espr-logo-original.jpg` current, `espr-logo-2026-12-20.png` kept as the colour-token record); logo email header `src/config/email-brand.ts`; the one logo component `src/components/layout/brand-logo.tsx` (`BrandLogo`; renamed from `brand-mark.tsx` 2026-12-24). Market transition plan: `docs/market-transition.md`. US catalogue proposal: `docs/catalog/` (2026-12-08). Static assets: `public/brand/` (logo), `public/carriers/` (carrier logos shown beside the order's carrier on the tracking page, owner 2026-12-25: UPS, FedEx and DHL full-colour files from Wikimedia Commons, USPS eagle mark from Simple Icons), `public/preview/` (preview-only sample imagery from the owner's mockups). Generated database types: `src/lib/supabase/database.types.ts` (single canonical location). Privileged server-only client: `src/lib/supabase/service.ts` (system jobs only, 2026-12-11; Stripe payment confirmation, 2026-12-14). Stripe checkout server code: `src/features/checkout/server/` (2026-12-14). Icon registry (constitution section 3, owner 2026-12-14): `src/components/ui/icons.ts`. Colour tokens for non-CSS consumers (constitution section 2, owner 2026-12-14): `src/config/design-tokens.ts`. Instant updates (constitution section 13, owner 2026-12-14): `src/lib/supabase/realtime.ts` (shared Realtime channels), `src/features/catalog/live-variants.ts` and `src/features/catalog/components/live-card-price.tsx` (live price and stock), `src/features/catalog/server/cache.ts` (catalogue cache expiry), `src/features/cart/components/cart-updates.tsx`, `src/components/layout/admin-live-refresh.tsx`. Guided checkout (owner 2026-12-14): `src/features/checkout/components/us-checkout.tsx` and the shared step controls `src/components/shared/steps.tsx`. US place data: `src/features/delivery/data/us-places.json`, generated by `scripts/build-us-places.mjs` (2026-12-14). Email configuration status: `src/server/config/email.ts`. Checkout and post-purchase (constitution section 14, owner 2026-12-14): routes `api/address/check` (ZIP, city and state agreement), `api/orders/receipt` (private order link and receipt email for the customer's own order), `(storefront)/track/receipt` (receipt page) and `(storefront)/receipt/[number]/[name]` (receipt magic link, `?k=` signed key; replaces the earlier `order/[token]`), `(storefront)/checkout/loading.tsx` (instant checkout outline), `src/components/shared/link-pending.tsx` (spinner on a tapped link); `src/lib/signed-id.ts` (signed record links and short link keys, shared with review unsubscribe links); `src/features/orders/receipt-link.ts` (readable receipt path); `src/features/checkout/{refusal,checkout-storage,use-place-check}.ts` and `components/us-phone-field.tsx`; `src/features/orders/{order-row,receipt,receipt-email,receipt-delivery}.ts`, `components/{order-receipt,order-tracking,receipt-view,receipt-tools}.tsx` and `server/{order-link,order-receipt}.ts`. The planned `api/receipts` route is not needed (receipts are pages and `api/orders/receipt`). Admin "Today" list (owner 2026-12-25): `src/features/reporting/{today.ts,server/today.ts,components/today-card.tsx}`. Delivery promise check (owner 2026-12-25): `src/features/reporting/{delivery-promise.ts,server/delivery-promise.ts}`, shown in Analytics → Fulfilment. Admin command centre (owner 2026-12-23): `src/features/reporting/{periods,chart-data,insights}.ts`, `server/{dashboard,analytics,admin-search}.ts`, `actions.ts` (Ctrl+K search), `components/{stat-tile,date-range-menu,donut-chart,trend-card,welcome-banner,share-list,insights-card}.tsx`; `src/components/layout/{admin-account-menu,admin-command,admin-alerts-menu}.tsx`; `src/components/shared/admin-alert.tsx`. Product editor (owner 2026-12-23; two steps since the same day): `src/features/catalog/{shipping-units,spec-rows}.ts`, `components/product-editor-shipping.tsx`; product description marks rendered safely: `src/features/catalog/rich-text.ts` (owner 2026-12-23; `product-editor-start.tsx` removed: images and links moved into `product-editor-media.tsx`). All products list with price and stock changed in place (owner 2026-12-23): `components/admin-products-list.tsx`. In-place value editing shared by admin lists: `src/components/shared/quick-cell.tsx`; inventory list: `src/features/inventory/components/inventory-list.tsx` (2026-12-23). Product import (owner 2026-12-23): `src/features/catalog/import/{network,robots,extract,suggest-category,fixture}.ts` (pure, unit-tested), `server/safe-fetch.ts`, `import-actions.ts`, `components/product-editor-media.tsx`. Pre-launch state (owner 2026-12-24): `src/config/launch.ts` (notice, search-engine blocking, example reviews until launch) and `src/components/layout/pre-launch-notice.tsx`. One-time copy of outside product photos into storage (owner 2026-12-24): `src/features/catalog/components/copy-outside-photos.tsx`. Approximate local-currency prices (owner 2026-12-23): route `api/currency`, `src/lib/money/local-currency.ts`, `src/server/config/fx-rates.ts`, `src/components/shared/local-price.tsx`. ESLint enforces that `src/components/ui` and `src/lib` do not import features or routes.

# ESPR engineering status — single source of current state

Every agent reads this file before starting work and updates it in the same commit/PR as the work (rules: AGENTS.md "Coordination and handover"). Dates are UTC. If this file disagrees with the repository, open PRs or the live systems, stop and record the mismatch under "Contradictions" instead of guessing.

Last updated: 2026-12-08 by Claude Code (cloud session, branch `claude/hugchoice-us-details`)

## Active work (claims)
One row per agent task. Claim scope here and push **before** starting. Do not work inside another agent's claimed scope. A claim not updated for 3 days is stale: flag it under "Contradictions" for the owner to release; never take it over silently.

| Agent | Branch / PR | Claimed scope | State | Last updated |
|---|---|---|---|---|
| Claude Code | `claude/espr-setup-audit` / [PR #1](https://github.com/esrpcheremeh/espr-commerce-store/pull/1) | Database audit, baseline + proposed migrations, CI validation, ADR 0001, cloud-first doctrine, coordination protocol | Merged by owner 2026-12-06 13:49 UTC (`4dd455b`) | 2026-12-06 |
| Claude Code | `claude/status-after-pr1` / [PR #2](https://github.com/esrpcheremeh/espr-commerce-store/pull/2) | Update STATUS.md after PR #1 merge; branch protection check; make `validate` run on every PR; record Vercel project | Merged by Claude Code on owner instruction (2026-12-06, `462894d`) | 2026-12-06 |
| Claude Code | `claude/vercel-env-config` / [PR #3](https://github.com/esrpcheremeh/espr-commerce-store/pull/3) | Vercel public Supabase env vars; `.env.example`, DEPLOYMENT.md; record owner decisions (ADR §5, tokens) | Merged by Claude Code on owner instruction (2026-12-06, `bcf4b15`) | 2026-12-06 |
| Claude Code | `claude/apply-baseline-migrations` / [PR #4](https://github.com/esrpcheremeh/espr-commerce-store/pull/4) | Record baseline + apply `20261206120100`, `20261206120200` in production (owner-approved); docs; Paystack + domain decisions | Merged by Claude Code on owner instruction (2026-12-06, `2124297`) | 2026-12-06 |
| Claude Code | `claude/public-launch` | Public launch: allow search indexing in production; record auth URL change | Merged by Claude Code on owner instruction ("Launch publicly now") | 2026-12-06 |
| Claude Code | `claude/phase1-app-foundation` / [PR #5](https://github.com/esrpcheremeh/espr-commerce-store/pull/5) | Phase 1 application foundation: Next.js storefront + admin workspace, Supabase read integration (RLS), preview fixtures, CI, Vercel preview builds (owner-approved); storefront restyled to the owner's approved home-page designs (2026-12-06) | Approved by owner 2026-12-06 ("merge and make it live"): merged by Claude Code; first production release | 2026-12-06 |
| Claude Code | `claude/home-category-sections` | Home page revamp to the owner's mockup: category photo shortcuts, Featured Categories chips, 5 category sections × 4 products (2 per row mobile, 4 desktop), 20 labelled demo products with Unsplash photos (preview only), mobile Search button, trust strip under the hero | Merged on owner approval ("Merge"), PR #7 | 2026-12-06 |
| Claude Code | `claude/live-starter-catalogue` | Owner: show the 20 starter products on the live site, no "demo"/"sample" wording anywhere in the storefront; checkout stays locked | Merged on owner instruction, PR #8 | 2026-12-06 |
| Claude Code | `claude/checkout-o2c` | Owner: three branded photos replaced; order-to-cash journey (one-page checkout, Deliver to carried into checkout, Ghana address autocomplete, simulated MoMo/card/pay-on-delivery, confirmation, live tracking, receipt, cancel/refund) unified under `/track`; orders kept on the device, no database writes | Merged, PR #9 | 2026-12-06 |
| Claude Code | `claude/footer-policies` / [PR #10](https://github.com/esrpcheremeh/espr-commerce-store/pull/10) | Footer + Privacy, Terms, Shipping, Returns, About, Contact pages; customer-friendly checkout/help wording | Approved by owner 2026-12-06 ("Approved"); merged | 2026-12-06 |
| Claude Code | `claude/ads-retargeting` | Owner 2026-12-07 chose ads retargeting: consent banner, Meta Pixel + Google tag loaded only after consent and only when IDs are set (NEXT_PUBLIC_META_PIXEL_ID, NEXT_PUBLIC_GOOGLE_TAG_ID); view/add-to-cart/checkout/purchase events; Privacy "Cookies and Advertising" | Merging on green (standing approval); inactive until the owner supplies IDs | 2026-12-07 |
| Claude Code | `claude/auth-contact-refresh` | Owner 2026-12-07: delivery address chosen at checkout only (header "Deliver to" removed); modern sign-in/sign-up with show-password, forgot/reset password; simpler Contact (WhatsApp/call/email cards, map, Accra Central CBD address), About, plain-language policy summaries; floating WhatsApp chat (+1 717 885 4416) | Merging on green (standing approval) | 2026-12-07 |
| Claude Code | `claude/distance-delivery` | Owner 2026-12-07: no free delivery; delivery priced by distance (ride-fare style, slightly below Ghana courier rates); missed-delivery wording; footer "Developed by" and sized like the rest of the site. Migration `20261207090000` | Approved by owner ("approve delivery migration"); migration applied 2026-12-07; merged | 2026-12-07 |
| Claude Code | `claude/policy-details` | Owner: store phone/email/name/address on policy and contact pages; policies in the standard online-store format | Merging on green (standing approval) | 2026-12-06 |
| Claude Code | `claude/pdp-redesign` | Owner 2026-12-07: product page redesign to the mockup (gallery with thumbnails/swipe/zoom/full screen/share/save, options from variants, delivery estimate by area, Buy now, tabs, Similar products, Recently viewed, Quick View). Real data only: no reviews table yet, so "No reviews yet"; Frequently Bought Together not built (needs approved co-purchase data). No database changes | Approved by owner 2026-12-07 ("Approve product page"); merged | 2026-12-07 |
| Claude Code | `claude/whatsapp-reminders` | Owner 2026-12-07 ("approve reminders table + free version"), alongside ads retargeting: "Get deals on WhatsApp" sign-up, optional WhatsApp tick box at checkout, admin "WhatsApp reminders" list (didn't finish / everyone) with one-tap Send on WhatsApp from the store's phone (free, no paid API). Migration `20261207120000` (`marketing_contacts`) | Migration applied 2026-12-07; merged, PR #17 | 2026-12-07 |
| Claude Code | `claude/brand-archive-hugchoice` | Owner 2026-12-07: company renamed **Hug Choice LLC** (registered, USA market first; may move to Ghana later). Ghana design archived in `docs/design/espr-ghana/` with frozen branch `claude/espr-ghana-design-2026-12-07`; Hug Choice logo reference in `docs/design/hugchoice/`. No site changes yet: US rebrand awaits owner answers (logo file, US address/phone, payments, shipping) | Docs only; merged, PR #18 (superseded by `design-archive/ESPR-Ghana/`) | 2026-12-07 |
| Claude Code | `claude/hugchoice-brand` | Owner brief 2026-12-07 "ESPR → Hug Choice LLC": permanent archive `design-archive/ESPR-Ghana/` (originals, mockups, monochrome logos, tokens, market config, policies, checksums); brand/market separation (`src/config/brand.ts`, `src/config/market.ts`, role-named colour tokens `navy`/`royal`/`accent`); Hug Choice logo set and colours; market transition plan `docs/market-transition.md`. Preview uses `NEXT_PUBLIC_BRAND=hugchoice` (Vercel preview, this branch only). Production unchanged (ESPR is the default) | Owner approved the Hug Choice design 2026-12-07; merged, PR #19. Production stays ESPR until step 8 of `docs/market-transition.md`. Next: step 2, US market layer in code | 2026-12-07 |
| Claude Code | `claude/database-o2c` | Owner: "approve database plan": migration `20261206180000` (starter catalogue seeded in the database, orders/payments/tracking stored in the database with simulated payments, guest checkout via anonymous sign-in, admin "Remove starter products" button); applied to production 2026-12-06 | Merged, PR #11 | 2026-12-06 |
| Claude Code | `claude/us-market-layer` | Step 2 of `docs/market-transition.md`, owner request 2026-12-07 ("Start US market layer"): US market in code behind `NEXT_PUBLIC_MARKET=us`. Market-aware money (`formatMoney`), phone (`src/lib/phone.ts`), US address form and validation, card-only payments; ordering and WhatsApp sign-up held back until the database accepts US data. No DB, data or production change; Ghana build unchanged (e2e 49 passed) | Owner approved 2026-12-07; merged, PR #20. Production stays Ghana. Next: step 3, database migration for USD and US addresses (owner approval of each change) | 2026-12-07 |
| Claude Code | `claude/hugchoice-us-details` | Owner answers 2026-12-08: name Hug Choice LLC confirmed; brand pack (favicon adopted; logo SVGs wrap images, so the sharper logo is kept; originals in `docs/design/hugchoice/originals/`); ships to all states; New York time zone; hours Mon–Sat 8:00–5:30; phone, WhatsApp and email unchanged. US store details moved to the market config; the US contact page hides address and map until a real NY street address is supplied. Tax (DOR) and price plans in `docs/market-transition.md`. Ghana site unchanged | Merged, PR #21. Waiting for the owner: NY street address, sales-tax registrations, real products | 2026-12-08 |

States: `in progress`, `blocked`, `awaiting owner review`, `approved`, `merged`, `abandoned`.

## Current state of the system
| Area | State | Evidence / detail |
|---|---|---|
| Production database (`esrp`) | 15 tables, 15 views; RPCs `adjust_inventory`, `place_order`, `progress_my_orders`, `cancel_my_order`, `remove_starter_data`; starter catalogue (20 products, 5 categories, 23 options) seeded; anonymous sign-ins on (guest checkout); security advisor: only the expected guest-session warnings and leaked-password protection (needs a paid plan) | `docs/handoffs/2026-12-06-database-audit.md`, DATABASE_REGISTRY.md |
| Migrations | Production history (2026-12-06): `20261206120000` recorded (not executed), `20261206120100` and `20261206120200` applied. Pre-check 0 catalog differences; post-check differs only by the intended grants and new function | PR #4 |
| Migration validation | GitHub Actions, PostgreSQL 17, check `validate` on every PR (full validation only when database files change): passed for commit 8acf0e5 (0 catalog differences, 18 assertions) | [run 47652822130](https://github.com/esrpcheremeh/espr-commerce-store/actions/runs/47652822130) |
| Application code | Phase 1 foundation on branch `claude/phase1-app-foundation` (not merged): storefront, customer account, admin workspace (read-only), labelled preview fixtures. No mutations enabled | ADR 0002 |
| GitHub `main` | Protected (owner, 2026-12-06). Exact rules not readable from agent sessions. Observed: `validate` and `status-updated` are required; PRs become mergeable once both pass (no approving review required) | PR #2 |
| Vercel | Project `espr-commerce-store` (`prj_EXOj4zoiSNwXqacHz2VKNdAfITeR`) in team ESRP (Hobby), linked to this repo, production branch `main`. Preview builds enabled (owner-approved Phase 1); production builds cancelled by Ignored Build Step. Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (all targets), `ESPR_PREVIEW_FIXTURES=1` (preview, development); no secret keys | DEPLOYMENT.md |
| Deployments | Production: enabled 2026-12-06 (owner-approved) at `esprstore.vercel.app`, public; shows the 20-product starter catalogue (owner decision 2026-12-06) until real products are published; checkout locked. Preview: branch builds, behind Vercel login | DEPLOYMENT.md |
| Implementation plan | ADR 0001 accepted in part; ADR 0002 application foundation | `docs/decisions/0001-database-reconciliation-plan.md` |

## Waiting on the owner
1. Done 2026-12-06: owner approved merging PR #5 and the first production release.
2. Done 2026-12-06: approved logo and favicon SVGs supplied and in use (`docs/design/brand-assets.md`).
3. Done 2026-12-06: Supabase Auth Site URL `https://esprstore.vercel.app`, redirect allow-list (production + `*-esrp.vercel.app` previews). Turnstile CAPTCHA deferred by the owner ("later"); it needs a Cloudflare site key/secret from the owner's Cloudflare account.
4. Done 2026-12-06: esrpcheremeh@gmail.com and nicsdavid@gmail.com signed up and hold the `owner` role. Shared simple passwords declined for security.
5. Paystack merchant account (owner, later): needed before payment keys can be configured (test keys first).
6. Domain deferred until purchased; `*.vercel.app` in use. CAPTCHA: Cloudflare Turnstile approved.
7. Approve the next database migration batch when drafted (checkout, reservations with `pg_cron`, `audit_events`, Paystack webhook/payment events, receipt numbers) per ADR 0001.
8. Approve adding `SUPABASE_SECRET_KEY` to Vercel only when server code needs it (not needed now).
9. 2FA on Vercel, Supabase and GitHub: owner will enable later (sole account holder). Recommended because tokens do not expire.
11. Orders are stored in the database since 2026-12-06 with simulated payments (no money moves); they advance placed → delivered in 6 minutes. Admin → Products has "Remove starter products", which also deletes these test orders. Real orders need the orders/payments migration batch (item 7) and Paystack (item 5). Delivery is priced by distance from Osu, Accra (`src/config/delivery.ts`): GHS 7 + GHS 1/km for 20 km + GHS 0.12/km after, GHS 10–120; no free delivery (owner, 2026-12-07).
12. Policy pages restyled to the standard online-store policy format (2026-12-06) with the owner's details: ESPR COMMERCE STORE, Oxford Street, Osu, Accra; +1 717 800 7732; esrpcheremeh@gmail.com. Still open: the Data Protection Commission registration number (not invented; the page says registration is in progress), courier rates and times, the free-delivery threshold, the missed-delivery rule, and the About story. These stay marked "Needs approval" on previews. Legal review recommended before trading.
13. Win-back: owner chose ads retargeting (2026-12-07). Needs from the owner: Meta Pixel ID (Meta Events Manager) and Google tag ID (Google Ads, AW-…) to add as Vercel env vars; ad budget is the owner's decision. Language switcher: owner chose Twi; translations need a native-speaker check.
10. Confirm the store promises shown on the home page before launch, especially "Easy Returns: hassle-free within 7 days" (a returns policy must be published) and "Fast Delivery across Ghana".

## Do not touch without owner approval
- Production database: no DDL, no data changes, no migration-history writes (except owner-approved batches, last: `20261206180000`). Never run `supabase db push`.
- Merging to `main` (each PR needs owner approval), paid features, Supabase GitHub integration/branching. Production deploys automatically from `main` since 2026-12-06 (owner-approved).
- Applied or recorded migrations: never edit; fix forward.

## Recently completed
| Date | Agent | What | Evidence |
|---|---|---|---|
| 2026-12-06 | Claude Code | Read-only database and security audit; registry reconciliation | `docs/handoffs/2026-12-06-database-audit.md` |
| 2026-12-06 | Claude Code | Baseline migration from live catalog; 2 proposed migrations; isolated validation | PR #1, CI run above |
| 2026-12-06 | Claude Code | Cloud-first doctrine in AGENTS/CLAUDE/SYSTEM_DOCTRINE/DEPLOYMENT; cloud CI | PR #1 |
| 2026-12-06 | Claude Code | Coordination protocol (this file, AGENTS.md rules, `status-updated` check) | PR #1 |
| 2026-12-06 | Owner | Merged PR #1; enabled branch protection on `main` | merge `4dd455b` |
| 2026-12-06 | Owner + Claude Code | Vercel connected to GitHub (owner); single project created via API with builds disabled, no deployment (Claude) | Vercel project `espr-commerce-store` |
| 2026-12-06 | Claude Code | Merged PR #2 on owner instruction | merge `462894d`; Vercel deployment for it CANCELED |
| 2026-12-06 | Claude Code | Configured `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in Vercel (all targets, encrypted); verified by name/target and by hash against Supabase; no deployment triggered | DEPLOYMENT.md "Environment variables" |
| 2026-12-06 | Owner | Tokens have no expiry; ADR 0001 §5 items 2–4 approved as proposed | ADR 0001 §5 |
| 2026-12-06 | Claude Code | Public launch (owner-approved): production indexable (robots), previews stay noindex; Supabase Auth Site URL and redirect allow-list set via Management API | this file |
| 2026-12-06 | Owner + Claude Code | Owner approved merge and go-live; Ignored Build Step removed (production builds on), Deployment Protection set to previews only (production public); PR #5 merged | DEPLOYMENT.md |
| 2026-12-06 | Claude Code | Approved logo and favicon in use; white text on orange buttons and storefront sample banner removed (owner decisions); speed: Vercel functions moved to Dublin (`dub1`, next to Supabase eu-west-1) via `vercel.json`, catalogue cached (60 s), shop pages pre-rendered on the CDN, auth session refresh limited to account/admin/login | `docs/design/brand-assets.md`, DEPLOYMENT.md |
| 2026-12-06 | Claude Code | Storefront restyled to the owner's approved mobile and desktop home designs: header nav, Deliver to, category sidebar, hero carousel, trust strip, product cards (save, real discounts, Add to Cart), bottom tabs; new pages /deals, /categories, /help; prices shown as "GHS 1,650.00" | `docs/design/brand-assets.md` |
| 2026-12-06 | Claude Code | Phase 1 application foundation (ADR 0002); Vercel preview builds enabled (production still cancelled); `ESPR_PREVIEW_FIXTURES` set for preview; app CI added | branch `claude/phase1-app-foundation` |
| 2026-12-06 | Claude Code | Production: created `supabase_migrations.schema_migrations`, recorded baseline, applied `20261206120100` and `20261206120200` (owner-approved), each in its own transaction | DATABASE_REGISTRY.md |
| 2026-12-06 | Owner | Payment provider Paystack; domain deferred (`*.vercel.app` meanwhile) | ADR 0001 §5 |
| 2026-12-06 | Claude Code | Deleted duplicate Vercel project `espr-commerce-store-wggt` and its 2 READY deployments (owner-approved); Vercel CLI 68.6.0 verified in session via environment token | this file |

## Contradictions and open questions
None open.
- Resolved 2026-12-06: duplicate Vercel project `espr-commerce-store-wggt` (created from the import page, with a live production deployment of `main` @ `4dd455b`, docs only) was deleted with owner approval, and its 2 deployments were deleted. Only `espr-commerce-store` (builds disabled) remains; its deployments are all CANCELED.
- Resolved 2026-12-06: PR #2 (docs only) was `blocked` after `status-updated` passed because the required `validate` check never ran on docs-only PRs. After `validate` was changed to run on every PR, PR #2 became `clean` (both checks passed), so no approving review is required by the current rules.

## Session logs
Detailed, dated session records (append-only): `docs/handoffs/YYYY-MM-DD-<topic>.md`.
- `2026-12-06-database-audit.md`

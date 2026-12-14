# Deployment and cloud development
## Existing infrastructure (reported / screenshot)
GitHub: https://github.com/esrpcheremeh/espr-commerce-store. Supabase project `esrp` in organization `esrpcheremeh`, Ireland region, free plan. Vercel account created, project linkage unverified. Dedicated Google identity for ESPR. Preserve existing resources; do not create duplicates. Repository visibility and actual permissions require verification.

## Verified 2026-12-06 (Claude Code cloud session, read-only)
- Supabase: ESPR account token sees exactly one project, `esrp`, eu-west-1 (Ireland), active/healthy. Org name not readable with that token's scopes. Read-only SQL verified. No migration history in the database.
- Vercel: account `esrpcheremeh-8642`, team **ESRP** (hobby). One project, `espr-commerce-store`, linked to this repository (created 2026-12-06). **Preview builds enabled 2026-12-06 (owner-approved, Phase 1); production builds still cancelled** by the Ignored Build Step `if [ "$VERCEL_ENV" = "production" ]; then exit 0; else exit 1; fi`. Framework `nextjs`, Node 22.x. Environment variables: see below.
- GitHub: repository is public. Claude cloud sessions push with normal `git push` (session GitHub identity has write access as a collaborator); the GitHub MCP plugin (acts as `esrpcheremeh`, repository-scoped fine-grained token saved on the ESPR cloud environment) is a fallback.
- Supabase Auth config still on defaults: site URL `http://localhost:3000`, empty redirect allow-list, minimum password length 6, no CAPTCHA. Must change before launch.

## Environment variables (Vercel project `espr-commerce-store`)
Names follow `.env.example`. Values are set only in Vercel; never in GitHub, chat or logs. Verified 2026-12-06 through the Vercel API (names, type and targets only; the publishable key in Vercel was checked against Supabase by hash, without printing it).

| Variable | Vercel status | Targets | Source / note |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Configured 2026-12-06 (encrypted) | production, preview, development | Supabase project `esrp` API URL. Public by design |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Configured 2026-12-06 (encrypted) | production, preview, development | Supabase publishable key (`sb_publishable_…`). Public by design; RLS and grants enforce access |
| `ESPR_PREVIEW_FIXTURES` | Configured 2026-12-06 (plain, value `1`) | preview, development | Admin workspace sample data on previews (ignored in production). The storefront starter catalogue shows on every deployment, production included, while the live catalogue is empty (owner decision 2026-12-06); only `ESPR_PREVIEW_FIXTURES=0` turns it off |
| `NEXT_PUBLIC_SITE_URL` | Not configured | — | Owner deferred the domain (2026-12-06); free domains `esprstore.vercel.app` and `espr-commerce-store.vercel.app` are assigned. Set when the first release is approved |
| `SUPABASE_SECRET_KEY` | Not configured | Production only | Privileged, bypasses RLS. Owner-approved uses, through `src/lib/supabase/service.ts`, calling `service_role`-only routines: the review request email job and unsubscribe link (2026-12-11), and Stripe card payments (2026-12-14: place the pending order for a verified customer, confirm payments Stripe reports, record refunds, cancel unpaid orders). Card checkout stays off until this key is set. Added by the owner in Vercel, type `sensitive`, never in chat or previews (previews share the production database) |
| `GMAIL_APP_PASSWORD`, `GMAIL_USER` | Not configured | Production only | Review request emails from the store Gmail (owner 2026-12-11, "Store Gmail for now"). App password from the store Google account (2-Step Verification on, Security, App passwords), type `sensitive`. `GMAIL_USER` optional (defaults to the store contact email) |
| `CRON_SECRET` | Not configured | Production only | At least 32 random characters, type `sensitive`. Vercel Cron sends it to `/api/cron/review-requests` (daily 15:17 UTC, `vercel.json`); it also signs unsubscribe links, so changing it invalidates links in emails already sent |
| `PAYMENT_PROVIDER`, `PAYMENT_SECRET_KEY`, `PAYMENT_WEBHOOK_SECRET` | Not configured | — | Ghana (archived): Paystack (approved 2026-12-06). Needs the owner's Paystack merchant account; secret key server-only, type `sensitive`. Use test keys for preview |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Not configured | Production with **test** keys while the store is in test mode (owner 2026-12-14); live keys only after owner go-live approval | US card payments: Stripe (ADR 0004, 2026-12-11). Server-only, type `sensitive`; added by the owner in Vercel, never in GitHub or chat. Prefer a restricted key |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Not configured | Preview, then Production | Public by design (pk_test_/pk_live_) |

Legacy `anon`/`service_role` JWT keys are not used. **Before launch on a `*.vercel.app` domain:** team Deployment Protection is `all_except_custom_domains`, so `*.vercel.app` production URLs require a Vercel login; production must be made public (or a custom domain added) at release time. Preview deployments currently share the production database's public keys; before previews run real code, decide whether previews may read production (RLS-limited) or need isolated data. Adding variables does not trigger a deployment; builds remain disabled.

## Application deployments (Phase 1)
- Every push to a non-`main` branch builds a Vercel **preview**. Previews are behind Vercel Deployment Protection: open them while signed in to the ESPR Vercel account.
- Production (owner-approved 2026-12-06): pushes to `main` build and deploy production at `esprstore.vercel.app` (alias `espr-commerce-store.vercel.app`). The Ignored Build Step was removed. Deployment Protection is `preview` only: production is public, previews need a Vercel login. Production shows the 20-product starter catalogue (unlabelled, owner decision 2026-12-06) until real products are published; checkout stays locked. Admin sample data never shows in production.
- Previews use the production Supabase project through the publishable key only (RLS-limited reads). With the live catalogue empty, previews show labelled sample data.
- Supabase Auth Site URL is still `http://localhost:3000` with an empty redirect allow-list: sign-in with password works, but confirmation emails link to localhost. Owner approval needed to set the Site URL/allow-list (and Turnstile CAPTCHA, approved provider) before relying on sign-up.
- Performance (2026-12-06): functions run in Dublin (`dub1`, set in `vercel.json`; free on Hobby) next to the Supabase project (eu-west-1). Previously they ran in Washington (`iad1`), adding transatlantic round trips to every request. The public catalogue is read without cookies and cached for 60 seconds; home, categories, deals, help, cart, track and product pages are pre-rendered and served from the CDN; the auth session refresh (proxy) runs only on `/account`, `/admin`, `/login` and `/auth`.
- Preview sample data is decided at build time for pre-rendered pages: `ESPR_PREVIEW_FIXTURES` must be set for the Preview environment (it is). CI builds twice (`npm run build:e2e`): with and without fixtures.
- CI: `.github/workflows/app-ci.yml` (lint, type check, unit tests, build, Playwright E2E at 7 widths); `database-validation.yml` unchanged.

## Cloud-first infrastructure review — 2026-12-06
Doctrine: AGENTS.md "Cloud-first operation". Every engineering path below runs without the owner's computer.

| Area | Cloud mechanism | Status |
|---|---|---|
| Source of truth | GitHub `esrpcheremeh/espr-commerce-store` (public); work on branches + PRs; `main` merged only with owner approval | In place |
| Agent workspace | Claude Code cloud sessions on the **ESPR Commerce Store** environment (personal, ESPR-only). Allowed hosts: `api.supabase.com`, `api.vercel.com`, `api.githubcopilot.com`; package registries allowed | In place |
| Secrets | Environment network secrets injected by the proxy: Supabase access token, Vercel token, GitHub fine-grained token (this repository only). None in the repository | In place. Owner confirmed (2026-12-06) the three tokens have no expiry date; rotate on suspicion of exposure or when access changes |
| Git push | Session GitHub identity is a write collaborator; GitHub MCP plugin as fallback | Verified (real push succeeded) |
| Migration validation | GitHub Actions `database-validation.yml` on PostgreSQL 17 (free for public repos); same script runs in any cloud session | Verified: first run passed on PR #1 (2026-12-06) |
| Supabase access | Management API, read-only SQL endpoint; no Supabase CLI or DB password required | In place (read-only) |
| Vercel | API token in the ESPR environment; project `espr-commerce-store` in team ESRP (Hobby) linked to this repository | Created 2026-12-06 via API with builds disabled (Ignored Build Step `exit 0`); no deployments. Pushes may show cancelled/ignored deployments, never built ones |

Remaining dependencies and gaps (none require the owner's computer; all owner steps can be done in a phone browser):
1. **Vercel**: done 2026-12-06 (GitHub connected by owner; project created with builds disabled). Enabling builds/deployments requires owner approval: remove the Ignored Build Step. Public Supabase variables configured 2026-12-06 (see "Environment variables").
2. **Recording the baseline migration** after approval: done from a cloud session through the Management API (no CLI/password needed). This writes `supabase_migrations` history in production and needs explicit approval.
3. **Branch protection on `main`**: enabled by the owner on 2026-12-06. Observed: PRs require passing `validate` and `status-updated`; `validate` runs on every PR (full database validation only when database files change). Agent sessions cannot read the rule details directly (GitHub REST API not reachable).
4. **Token lifecycle**: tokens do not expire (owner, 2026-12-06). Non-expiring tokens are higher risk: keep them scoped to ESPR, rotate in the environment settings if exposure is suspected, and enable 2FA on the Vercel, Supabase and GitHub accounts.
5. **Supabase GitHub integration / branching**: not enabled and not needed; preview branches are a paid feature. Do not enable without approval.
6. **Starting sessions**: the environment has no setup script; none is needed (validation runs in CI). Select the repository when starting a session.

## Setup sequence
1. Verify GitHub identity, repository, remote and permissions without changing global credentials. Use official agent GitHub authorization scoped to ESPR. Verify cloud checkout independently for each agent.
2. Configure Supabase project-scoped MCP initially read-only, limited to needed features; authenticate through official OAuth. Confirm project reference from dashboard and verify read-only query. Local MCP config does not establish cloud availability. Enable write tools only after explicit approval, preferably against isolated development data.
3. Review https://vercel.com/get-started.md for applicable setup; authorize Vercel GitHub integration only for ESPR. Verify existing project before importing. Do not deploy unfinished application or enable paid resources.
4. Configure environment variables in each supported secure environment. Public Supabase URL/publishable key may be exposed by design; secret/service-role keys, DB passwords, payment webhook secrets and provider credentials must remain server-only. Use .env.example with placeholders; ignore local secrets. Never put secrets in MCP URLs or committed configs.
5. Verify phone access to cloud sessions using the same authorized agent account. Never depend on a desktop or local workspace (AGENTS.md "Cloud-first operation"). Record limitations and handoff.

## Git and release workflow
Use separate task branches for concurrent agents, pull latest main, open PR, review diff and run checks. Protect main where available. Preview deployments must use isolated test data or restricted read-only access; never run destructive tests against production. Production release requires owner approval, verified migrations, environment variables, build checks and smoke tests. Configure automatic production deploy only after release policy is approved. Rollback app to known-good release; database rollback may require forward fix and restore plan, never blindly reverse migrations.

## Operational readiness
Verify DNS/SSL, auth redirect URLs, webhook endpoints/signatures, error monitoring, backups and restore rehearsal, budget limits, rate limits and access revocation. Free plan backup/availability limitations must be understood before accepting real orders. Document account ownership, MFA and recovery without recording credentials. Customer data retention and cross-border hosting require review. Record deployment URL, commit, migration version, environment, tests and release owner. No deployment certified; see the cloud-first review above for current blockers.

## Advertising tags (optional, public IDs)
`NEXT_PUBLIC_META_PIXEL_ID` (digits) and `NEXT_PUBLIC_GOOGLE_TAG_ID` (`AW-…` or `G-…`) switch on retargeting.
They are public identifiers, not secrets. Tags load only after the visitor accepts the cookie banner.
Redeploy after setting them (values are built into the page).

## Stripe card payments (owner 2026-12-14, ADR 0004)
Card checkout turns on by itself after a production deployment once all four are set in Vercel (Production, type Sensitive except the publishable key): `STRIPE_SECRET_KEY` (`sk_test_…` or a restricted `rk_test_…`), `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (`pk_test_…`, same account and mode), `STRIPE_WEBHOOK_SECRET` and `SUPABASE_SECRET_KEY`. Until then checkout keeps the simulated test-mode payment.

Webhook (Stripe Dashboard, Test mode → Developers → Webhooks → Add endpoint): URL `https://esprstore.vercel.app/api/webhooks/stripe`, event `payment_intent.succeeded`. Copy its signing secret (`whsec_…`) into `STRIPE_WEBHOOK_SECRET`. The server also checks each payment with Stripe right after the customer pays, so orders confirm even if a webhook is late; the webhook is the safety net.

Test cards (test mode only): `4242 4242 4242 4242` succeeds; `4000 0025 0000 3155` asks for 3-D Secure; `4000 0000 0000 9995` is declined. Any future expiry and any CVC. Orders paid with test keys are test orders (`is_simulated`): they move through the demo shipment timeline and are removed by the admin "remove starter data" action before launch.

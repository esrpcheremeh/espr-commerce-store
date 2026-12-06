# Deployment and cloud development
## Existing infrastructure (reported / screenshot)
GitHub: https://github.com/esrpcheremeh/espr-commerce-store. Supabase project `esrp` in organization `esrpcheremeh`, Ireland region, free plan. Vercel account created, project linkage unverified. Dedicated Google identity for ESPR. Preserve existing resources; do not create duplicates. Repository visibility and actual permissions require verification.

## Verified 2026-12-06 (Claude Code cloud session, read-only)
- Supabase: ESPR account token sees exactly one project, `esrp`, eu-west-1 (Ireland), active/healthy. Org name not readable with that token's scopes. Read-only SQL verified. No migration history in the database.
- Vercel: account `esrpcheremeh-8642`, team **ESRP** (hobby). **No Vercel project exists** in personal or team scope, so no GitHub link yet and no duplicates.
- GitHub: repository is public; anonymous clone works. Plain `git push` from the Claude cloud session is refused for its linked GitHub identity. Writes go through the GitHub MCP plugin (acts as `esrpcheremeh`, fine-grained token scoped to this repository, saved on the ESPR cloud environment).
- Supabase Auth config still on defaults: site URL `http://localhost:3000`, empty redirect allow-list, minimum password length 6, no CAPTCHA. Must change before launch.

## Setup sequence
1. Verify GitHub identity, repository, remote and permissions without changing global credentials. Use official agent GitHub authorization scoped to ESPR. Verify cloud checkout independently for each agent.
2. Configure Supabase project-scoped MCP initially read-only, limited to needed features; authenticate through official OAuth. Confirm project reference from dashboard and verify read-only query. Local MCP config does not establish cloud availability. Enable write tools only after explicit approval, preferably against isolated development data.
3. Review https://vercel.com/get-started.md for applicable setup; authorize Vercel GitHub integration only for ESPR. Verify existing project before importing. Do not deploy unfinished application or enable paid resources.
4. Configure environment variables in each supported secure environment. Public Supabase URL/publishable key may be exposed by design; secret/service-role keys, DB passwords, payment webhook secrets and provider credentials must remain server-only. Use .env.example with placeholders; ignore local secrets. Never put secrets in MCP URLs or committed configs.
5. Verify phone access to cloud sessions using same authorized agent account. Do not assume desktop local workspace is cloud. Record limitations and handoff.

## Git and release workflow
Use separate task branches for concurrent agents, pull latest main, open PR, review diff and run checks. Protect main where available. Preview deployments must use isolated test data or restricted read-only access; never run destructive tests against production. Production release requires owner approval, verified migrations, environment variables, build checks and smoke tests. Configure automatic production deploy only after release policy is approved. Rollback app to known-good release; database rollback may require forward fix and restore plan, never blindly reverse migrations.

## Operational readiness
Verify DNS/SSL, auth redirect URLs, webhook endpoints/signatures, error monitoring, backups and restore rehearsal, budget limits, rate limits and access revocation. Free plan backup/availability limitations must be understood before accepting real orders. Document account ownership, MFA and recovery without recording credentials. Customer data retention and cross-border hosting require review. Record deployment URL, commit, migration version, environment, tests and release owner. Current blocker: agent usage limits and unverified integrations; no deployment certified.

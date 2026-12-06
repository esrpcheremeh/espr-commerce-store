# ESPR engineering status — single source of current state

Every agent reads this file before starting work and updates it in the same commit/PR as the work (rules: AGENTS.md "Coordination and handover"). Dates are UTC. If this file disagrees with the repository, open PRs or the live systems, stop and record the mismatch under "Contradictions" instead of guessing.

Last updated: 2026-12-06 by Claude Code (cloud session, branch `claude/status-after-pr1`)

## Active work (claims)
One row per agent task. Claim scope here and push **before** starting. Do not work inside another agent's claimed scope. A claim not updated for 3 days is stale: flag it under "Contradictions" for the owner to release; never take it over silently.

| Agent | Branch / PR | Claimed scope | State | Last updated |
|---|---|---|---|---|
| Claude Code | `claude/espr-setup-audit` / [PR #1](https://github.com/esrpcheremeh/espr-commerce-store/pull/1) | Database audit, baseline + proposed migrations, CI validation, ADR 0001, cloud-first doctrine, coordination protocol | Merged by owner 2026-12-06 13:49 UTC (`4dd455b`) | 2026-12-06 |
| Claude Code | `claude/status-after-pr1` / [PR #2](https://github.com/esrpcheremeh/espr-commerce-store/pull/2) | Update STATUS.md after PR #1 merge; branch protection check; make `validate` run on every PR; record Vercel project | Awaiting owner review | 2026-12-06 |

States: `in progress`, `blocked`, `awaiting owner review`, `approved`, `merged`, `abandoned`.

## Current state of the system
| Area | State | Evidence / detail |
|---|---|---|
| Production database (`esrp`) | 15 tables, 15 views, 3 private functions live; no migration history recorded; no business data | `docs/handoffs/2026-12-06-database-audit.md`, DATABASE_REGISTRY.md |
| Migrations | On `main` (PR #1): baseline `20261206120000` (record-only), proposed `20261206120100`, `20261206120200`. Merging is not approval to apply: none applied to or recorded in production | PR #1 |
| Migration validation | GitHub Actions, PostgreSQL 17, check `validate` on every PR (full validation only when database files change): passed for commit 8acf0e5 (0 catalog differences, 18 assertions) | [run 47652822130](https://github.com/esrpcheremeh/espr-commerce-store/actions/runs/47652822130) |
| Application code | None. Stack scaffolding not approved | FOLDER_STRUCTURE.md |
| GitHub `main` | Protected (owner, 2026-12-06). Exact rules not readable from agent sessions. Observed: `validate` and `status-updated` are required; PRs become mergeable once both pass (no approving review required) | PR #2 |
| Vercel | Project `espr-commerce-store` (`prj_EXOj4zoiSNwXqacHz2VKNdAfITeR`) in team ESRP (Hobby), linked to this repo, production branch `main`. Builds disabled (Ignored Build Step `exit 0`); 0 deployments; 0 environment variables | DEPLOYMENT.md |
| Deployments | None | — |
| Implementation plan | ADR 0001 proposed | `docs/decisions/0001-database-reconciliation-plan.md` |

## Waiting on the owner
1. Approve recording the baseline in production migration history; approve or reject `20261206120100` and `20261206120200`.
2. ADR 0001 §5: payment provider, `audit_events` table, `pg_cron` and reservation window, receipts model, production domains.
3. Token expiry dates (not values) for the ESPR environment's Supabase, Vercel and GitHub tokens.

## Do not touch without owner approval
- Production database: no DDL, no data changes, no migration-history writes. Never run `supabase db push`.
- Merging to `main`, deployments, Vercel builds, paid features, Supabase GitHub integration/branching.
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

## Contradictions and open questions
- 2026-12-06, Claude Code: **duplicate Vercel project with a live deployment.** Besides `espr-commerce-store` (`prj_EXOj4zoiSNwXqacHz2VKNdAfITeR`, builds disabled), team ESRP has `espr-commerce-store-wggt` (`prj_OdZZQosyFr4u76prfO4ahU2MTZ2J`), created 5 minutes later from the Vercel import page, with builds enabled and a READY production deployment of `main` @ `4dd455b` (repository docs only, no app, no env vars) at `espr-commerce-store-wggt.vercel.app`. Team protection is Vercel Authentication `all_except_custom_domains`. Owner decision needed: delete the duplicate (recommended; removes its deployment) or keep it and delete the other. Agents must not touch either until decided.
- Resolved 2026-12-06: PR #2 (docs only) was `blocked` after `status-updated` passed because the required `validate` check never ran on docs-only PRs. After `validate` was changed to run on every PR, PR #2 became `clean` (both checks passed), so no approving review is required by the current rules.

## Session logs
Detailed, dated session records (append-only): `docs/handoffs/YYYY-MM-DD-<topic>.md`.
- `2026-12-06-database-audit.md`

# ESPR engineering status — single source of current state

Every agent reads this file before starting work and updates it in the same commit/PR as the work (rules: AGENTS.md "Coordination and handover"). Dates are UTC. If this file disagrees with the repository, open PRs or the live systems, stop and record the mismatch under "Contradictions" instead of guessing.

Last updated: 2026-12-06 by Claude Code (cloud session, branch `claude/espr-setup-audit`)

## Active work (claims)
One row per agent task. Claim scope here and push **before** starting. Do not work inside another agent's claimed scope. A claim not updated for 3 days is stale: flag it under "Contradictions" for the owner to release; never take it over silently.

| Agent | Branch / PR | Claimed scope | State | Last updated |
|---|---|---|---|---|
| Claude Code | `claude/espr-setup-audit` / [PR #1](https://github.com/esrpcheremeh/espr-commerce-store/pull/1) | Database audit, baseline + proposed migrations, CI validation, ADR 0001, cloud-first doctrine, this coordination protocol | Awaiting owner review (not merged) | 2026-12-06 |

States: `in progress`, `blocked`, `awaiting owner review`, `approved`, `merged`, `abandoned`.

## Current state of the system
| Area | State | Evidence / detail |
|---|---|---|
| Production database (`esrp`) | 15 tables, 15 views, 3 private functions live; no migration history recorded; no business data | `docs/handoffs/2026-12-06-database-audit.md`, DATABASE_REGISTRY.md |
| Migrations | Baseline `20261206120000` (record-only), proposed `20261206120100`, `20261206120200`; none applied or recorded | PR #1 |
| Migration validation | GitHub Actions, PostgreSQL 17: passed for commit 8acf0e5 (0 catalog differences, 18 assertions) | [run 47652822130](https://github.com/esrpcheremeh/espr-commerce-store/actions/runs/47652822130) |
| Application code | None. Stack scaffolding not approved | FOLDER_STRUCTURE.md |
| Vercel | No project. Linking blocked: Vercel account has no GitHub login connection | DEPLOYMENT.md |
| Deployments | None | — |
| Implementation plan | ADR 0001 proposed | `docs/decisions/0001-database-reconciliation-plan.md` |

## Waiting on the owner
1. Review and merge decision for PR #1.
2. Approve recording the baseline in production migration history; approve or reject `20261206120100` and `20261206120200`.
3. Vercel: connect GitHub (Account Settings → Authentication) as `esrpcheremeh` and install the Vercel GitHub App on this repository only; then an agent creates the single project with builds disabled.
4. Branch protection on `main`, requiring the `validate` and `status-updated` checks.
5. ADR 0001 §5: payment provider, `audit_events` table, `pg_cron` and reservation window, receipts model, production domains.
6. Token expiry dates (not values) for the ESPR environment's Supabase, Vercel and GitHub tokens.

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

## Contradictions and open questions
None recorded.

## Session logs
Detailed, dated session records (append-only): `docs/handoffs/YYYY-MM-DD-<topic>.md`.
- `2026-12-06-database-audit.md`

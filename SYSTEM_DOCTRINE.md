# System doctrine
## Architecture
Prefer a modular application with clear storefront, admin, domain service and data access boundaries. Stack choice is pending approval; avoid premature microservices. GitHub is authoritative for code and versioned migrations; Supabase PostgreSQL is authoritative for business data. Browser state is a cache, never the authority for price, stock, permissions or payment status. Server validates every mutation. Reuse existing tables, views, RPCs and functions when appropriate; document justified additions. No legacy parallel implementations without migration and removal plan.

## Security and integrity
Default deny; least privilege; RLS on every exposed table; explicit grants and role-specific policies. Never trust client role claims or editable user metadata. Protect admin operations server-side and at data layer. Secrets server-only; use publishable keys in clients. No service-role key in browser. Privileged functions require explicit authorization, narrow grants, safe search_path and audit. Validate inputs, rate-limit sensitive endpoints, sanitize content, verify webhook signatures and protect against replay. Avoid storing card details; use provider-hosted payment flows. Minimize PII, redact logs, define retention and deletion with owner approval. Verify Ghana data protection and applicable cross-border obligations before launch.

## Transaction rules
Use integer minor units or exact numeric money, never floating point. Store currency explicitly. Atomic stock reservations and order creation; lock or conditionally update inventory to prevent overselling. Idempotency keys and unique constraints for checkout and payment events. Payment provider confirmation is authoritative for settlement evidence; verified database state drives UI. Never mark paid from browser redirects alone. Refunds and adjustments are auditable, not destructive edits. Historical order lines retain purchased prices and names.

## Quality and operations
No full-page reloads for routine mutations. Invalidate targeted caches and reconcile with server; do not claim success before confirmation. Handle offline, retries, duplicate clicks, slow networks and concurrent updates. Prefer server pagination, indexed search, bounded queries and measurable performance. Aim for responsive feedback within 1s where feasible, not a guaranteed network SLA. Log correlation IDs, structured errors and critical audit events without secrets. Use versioned migrations, staging or isolated test environments, backup/restore planning and rollback strategies. Never test destructive behavior in production. Review dependency vulnerabilities and access boundaries before release.

## Cloud-first engineering
All engineering runs in cloud environments with GitHub as the permanent source of truth; nothing depends on the owner's personal computer. Secrets live only in secure cloud configuration. Migration validation runs in isolated cloud databases, never production. Operational rules are in AGENTS.md ("Cloud-first operation"); infrastructure status is in DEPLOYMENT.md.

## Change discipline
Audit before change, preserve verified behavior, add regression tests, review migration impact, document assumptions. No paid services, production deploys or destructive operations without approval. Definition of done: requirements met, security and accessibility reviewed, relevant tests pass, documentation updated, known gaps disclosed. A deployed feature requires independent deployment evidence.

## Repository structure authority
Read `FOLDER_STRUCTURE.md` before any file creation, move, rename or deletion. Its canonical ownership, dependency boundaries and structural approval rules are mandatory. Do not scaffold the proposed stack until approved, or rearrange existing files to match the target tree without explicit approval. Record approved structural changes in the same pull request.

## Lean database authority (v1.2)
Read `DATABASE_REGISTRY.md` and `DATABASE_ARCHITECTURE.md` before database work. The 15-table baseline supersedes the earlier proposed list. Reuse existing authoritative objects and secure reference views first; justify and obtain approval for additional business tables. Preserve security, financial integrity and audit evidence over numeric targets. Register all approved changes in the same migration PR; inspect live schema before any DDL.

## Design and experience constitution
`HUG_CHOICE_DESIGN_CONSTITUTION.md` (owner-adopted 2026-12-14) is binding for every user-facing and administrative experience, including AI, analytics, integrations and mobile. It ranks below security, accessibility, law and verified business rules, and above the more specific design documents, which implement it. Changes need explicit owner approval and a recorded revision.

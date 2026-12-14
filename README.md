# ESPR Commerce Store — Engineering Constitution
Version 1.2 | Proposed baseline | 2026-12-06

This repository documentation governs the Ghana storefront, business administration and future AI capabilities. It is independent of coding agent and hosting vendor interfaces. Read AGENTS.md first, then SYSTEM_DOCTRINE.md, HUG_CHOICE_DESIGN_CONSTITUTION.md (the binding design and experience standard for every feature) and the domain documents relevant to the task. PRODUCT_REQUIREMENTS defines scope; HUG_CHOICE_DESIGN_CONSTITUTION sets the design and experience rules, and DESIGN_SYSTEM and UX_NAVIGATION_DOCTRINE record their approved implementation; DATABASE_ARCHITECTURE defines data contracts; DEPLOYMENT defines operational boundaries; AI_INTELLIGENCE defines future AI controls. CLAUDE.md is an adapter, not a competing constitution.

## Application (Phase 1)
Next.js 16 + TypeScript + Tailwind CSS 4 + shadcn/ui-style components + Supabase (ADR 0002). Checks run in GitHub Actions (`app-ci.yml`); Vercel builds preview deployments for branches. Scripts: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e`. Current status: `docs/handoffs/STATUS.md`.

## Authority and change control
Explicit owner-approved requirements govern scope; security, privacy and integrity constraints must not be silently weakened. If documents conflict, stop the affected work, identify the conflict and request a decision. Existing verified production behavior must be preserved unless explicitly changed. Proposed details are not evidence of implementation. Record approved changes in the affected document and a dated decision record in the same pull request. Do not rewrite the constitution merely to justify an implementation.

## Current baseline
Dedicated Google identity and GitHub, Supabase and Vercel accounts exist per owner report. Repository: https://github.com/esrpcheremeh/espr-commerce-store. Supabase dashboard showed project `esrp`, free plan, Ireland region, healthy database, no migrations or GitHub integration shown. Integration and deployment status is maintained in DEPLOYMENT.md (cloud-first review); database status in DATABASE_REGISTRY.md. All engineering is cloud-based (AGENTS.md). No application implementation is certified by these documents. Preserve the spelling of existing infrastructure identifiers.

## Delivery sequence
1. Verify infrastructure and project isolation. 2. Approve design assets and requirements. 3. Establish schema, security tests and development environment. 4. Build catalog and storefront. 5. Build inventory, checkout and orders. 6. Integrate payments and fulfillment. 7. Build admin reporting and harden release. 8. Introduce AI only after data readiness and approval.

## Repository structure authority
Read `FOLDER_STRUCTURE.md` before any file creation, move, rename or deletion. Its canonical ownership, dependency boundaries and structural approval rules are mandatory. Do not scaffold the proposed stack until approved, or rearrange existing files to match the target tree without explicit approval. Record approved structural changes in the same pull request.

## Lean database authority (v1.2)
Read `DATABASE_REGISTRY.md` and `DATABASE_ARCHITECTURE.md` before database work. The 15-table baseline supersedes the earlier proposed list. Reuse existing authoritative objects and secure reference views first; justify and obtain approval for additional business tables. Preserve security, financial integrity and audit evidence over numeric targets. Register all approved changes in the same migration PR; inspect live schema before any DDL.

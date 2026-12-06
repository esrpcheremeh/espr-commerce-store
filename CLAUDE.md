# Claude Code adapter
Read AGENTS.md and README.md in full before acting. They are the universal contract; this file does not override them. Read SYSTEM_DOCTRINE.md and task-specific documents. Use the existing ESPR repository and a dedicated branch. For cloud sessions verify repository access and project-scoped MCP availability; local CLI authentication does not prove cloud authentication. Use official OAuth flows, never request secrets in chat. If browser or MCP is unavailable, report the limitation and guide the owner through supported authorization. Follow the same completion gate and handoff format as AGENTS.md. Do not assume Codex credentials or session state are shared.

## Repository structure authority
Read `FOLDER_STRUCTURE.md` before any file creation, move, rename or deletion. Its canonical ownership, dependency boundaries and structural approval rules are mandatory. Do not scaffold the proposed stack until approved, or rearrange existing files to match the target tree without explicit approval. Record approved structural changes in the same pull request.

## Lean database authority (v1.2)
Read `DATABASE_REGISTRY.md` and `DATABASE_ARCHITECTURE.md` before database work. The 15-table baseline supersedes the earlier proposed list. Reuse existing authoritative objects and secure reference views first; justify and obtain approval for additional business tables. Preserve security, financial integrity and audit evidence over numeric targets. Register all approved changes in the same migration PR; inspect live schema before any DDL.

# AI intelligence — future phase

> **Governed by `HUG_CHOICE_DESIGN_CONSTITUTION.md`** (owner-adopted 2026-12-14). Read it first. Its section 10 sets the AI interface and safety rules; this document adds the AI controls. Conflicts are listed in its Annex A for the owner to decide; never resolve them silently.

AI is not a release-one dependency. It should help the owner decide what to do, not merely generate text. Start with deterministic reporting and transparent rules; add models only when sufficient quality data and owner approval exist.

| Capability | Inputs | Output and guardrail |
|---|---|---|
| Sales forecast | historical net sales, seasonality, promotions | forecast range, horizon, last trained date, backtest error; no guaranteed sales |
| Restock advice | available stock, reservations, sales velocity, lead time | suggested quantity and rationale; no automatic purchasing |
| Product insights | sales, returns, margin if known | best/slow sellers and evidence; no invented profit |
| Customer support | approved catalog, policies, own order status | grounded answer, escalation when uncertain; no access to other customers |
| Anomaly detection | payment/refund patterns and audit events | review flag, not accusation or automatic account freeze |
| Reports | authorized aggregate metrics | concise summary with links to underlying data and date range |

## Presentation
Separate AI Insights page on laptop and phone, consistent navy/orange branding, concise action cards, confidence or uncertainty, timestamp, evidence link, suggested action and dismiss/review controls. Charts distinguish actual from forecast. If data is insufficient, say so; no placeholder predictions in production.

## Safety and architecture
Use server-side scoped retrieval and role checks before model calls. Minimize PII, redact secrets, treat retrieved content as untrusted; prevent prompt injection from product descriptions and customer messages. Never grant model unrestricted SQL or service-role access. Model outputs are advisory and validated; no autonomous pricing, stock purchases, refunds, payment actions or customer messages without explicit approved workflow. Log model/version, input data window, output and approval without sensitive raw content. Provider, retention, cost limits and opt-in policy require approval. Provide kill switch and deterministic fallback.

## Evaluation
Compare forecast against simple baseline using time-based holdout; measure error and bias, monitor drift. Evaluate support factuality, escalation, cross-user isolation and injection resistance. Track recommendation acceptance and outcomes without claiming causality. Establish minimum data quality and accuracy thresholds before launch; thresholds are pending approval. No AI provider has been selected or integrated.

# Design system
## Identity
ESPR Commerce Store. Approved concept: navy and orange shopping bag/cart with motion lines, favicon left of wordmark with breathing space, transparent background, tagline SHOP • ORDER • RECEIVE where appropriate. Preserve original geometry and typography of approved assets; do not redraw, stretch or add a blue tile behind the favicon. Obtain actual approved SVGs before final branding; no source assets are embedded here.

## Brands (2026-12-07)
Colour tokens are named by role (`navy`, `royal`, `accent`, neutrals), and each brand sets their values: `src/config/brand.ts` and `[data-brand]` in `src/styles/globals.css`. Components never use a brand name or a raw hex value.
- **Active brand: ESPR (Ghana).** Values are in the table below. The full identity is archived in `design-archive/ESPR-Ghana/`.
- **Hug Choice LLC (USA):** draft for owner approval. Colours, logo files and rules are in `docs/design/hugchoice/README.md`: deep navy `#0A1A4F`, royal blue `#0038A8`, red accent `#D7141A`.

## ESPR tokens (role `accent` was named `orange` before 2026-12-07)
| Token | Value | Usage |
|---|---|---|
| navy | #082D55 | navigation, headings, primary text |
| accent (orange) | #FF7900 | brand accents, primary action background (white text, owner decision) |
| royal | #0B3A6B | banner gradient, footer sweep |
| surface | #FFFFFF | cards and pages |
| canvas | #F6F8FA | admin background |
| ink | #172536 | body text |
| muted | #526274 | secondary text |
| border | #DCE3EA | dividers |
| success | #167447 | verified success |
| danger | #B42318 | errors |

Use semantic CSS tokens, not scattered hex values. Proposed font: system sans-serif, with optional approved Inter. Base 16px storefront, 14–16px admin, headings 20–32px. Spacing scale 4,8,12,16,24,32,48px; radius 6–12px; restrained shadows. Meet WCAG 2.2 AA contrast, keyboard focus and accessible names. Never rely on color alone. Orange on white is not automatically accessible; test contrast.

## Storefront
Search prominent below or within compact navigation depending on width; category menus progressively disclose options. Real product photography, clear GHS price, availability, delivery information and purchase action. No invented reviews, scarcity or discounts. Product cards consistent, images aspect ratio 1:1, lazy loading with reserved space. Use approved imagery only.

## Admin
Desktop sidebar: Overview, Orders, Products, Inventory, Customers, Sales & Reports, Deliveries, Team, Settings, Logout; Marketing only when implemented. Mobile uses compact bottom navigation and More menu. Dashboard prioritizes actionable metrics, not decorative cards. Distinguish revenue, net sales and profit. Charts show real periods, units, source and empty states; no fabricated trends or decorative gradients. AI Insights is a distinct view with concise actionable cards and evidence links, not a generic chatbot dominating the dashboard.

## Component states
Every interactive component has loading, empty, error, disabled, success and focus states as applicable. Use consistent buttons, forms, tables, drawers, tabs, badges and pagination. Use skeletons only when layout is known. Confirm irreversible actions; inline validation explains recovery. Test 320, 375, 390, 430, 768, 1024 and 1440 CSS px widths, keyboard and touch. No horizontal page overflow. Approved logo variants and exact tokens remain pending asset verification.

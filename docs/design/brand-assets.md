# Brand asset provenance

| Asset | Status | Location |
|---|---|---|
| Approved logo (navy/orange shopping bag with motion lines + wordmark) | **Interim raster in use** (2026-12-06): cut unchanged from the owner's approved desktop home-page mockup, white background made transparent. Not redrawn. Replace with the approved SVG when supplied | `public/brand/espr-logo-interim.png`, used only by `src/components/layout/brand-mark.tsx` |
| Approved favicon | **Missing** | to be added under `public/brand/`; then replace `src/app/icon.svg` |
| Temporary icon | In use since Phase 1: navy rounded square, white "E", orange dot | `src/app/icon.svg` |
| Home banner photography | **Interim** (2026-12-06): cut from the owner's approved mockups (desktop and mobile hero) | `public/preview/hero-desktop.webp`, `public/preview/hero-mobile.webp` |
| Sample product photos | **Preview only** (2026-12-06): six product images cut from the owner's desktop mockup (badges and icons removed); used only by preview fixtures, never by live data | `public/preview/products/` |

Approved designs (owner, 2026-12-06): mobile home (iPhone and Android variants) and desktop home. The storefront follows them: header with main navigation and "Deliver to", category sidebar, search with Search button, hero carousel, trust strip, product cards with save, discount/New badges and Add to Cart, and a mobile bottom tab bar (Home, Categories, Deals, Orders, Account).

Deliberate differences from the mockups, for accessibility (WCAG 2.2 AA, DESIGN_SYSTEM.md):
- Orange buttons use navy text (5.3:1) instead of white (2.6:1, fails AA).
- Orange text links ("View All") use the darker `orange-700` (#c25700, 4.5:1).

To finish branding, the owner uploads the approved SVG files (logo, favicon, optional white variant) to `public/brand/` (GitHub web upload works from a phone); the agent then swaps them into `BrandMark` and the icon in one small PR. Real product photos come from the catalogue (`product_images`) once products are published.

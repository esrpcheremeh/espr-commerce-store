# Brand asset provenance

| Asset | Status | Location |
|---|---|---|
| Approved logo (navy/orange shopping bag with motion lines + wordmark) | **In use** (owner supplied SVG, 2026-12-06). Used as-is: never redrawn, recoloured or stretched | `public/brand/espr-logo.svg`, used only by `src/components/layout/brand-mark.tsx` |
| Approved favicon | **In use** (owner supplied SVG, 2026-12-06) | `public/brand/espr-favicon.svg`, copied to `src/app/icon.svg` |
| App icons (PNG) | Rendered from the approved favicon on white: Apple touch icon 180 px, PWA 192/512 px and maskable 512 px | `src/app/apple-icon.png`, `public/brand/icon-*.png` |
| Home banner photography | **Interim** (2026-12-06): cut from the owner's approved mockups (desktop and mobile hero) | `public/preview/hero-desktop.webp`, `public/preview/hero-mobile.webp` |
| Sample product photos | **Preview only** (2026-12-06): six product images cut from the owner's desktop mockup; used only by preview fixtures, never by live data | `public/preview/products/` |

Approved designs (owner, 2026-12-06): mobile home (iPhone and Android variants) and desktop home. The storefront follows them: header with main navigation and "Deliver to", category sidebar, search with Search button, hero carousel, trust strip, product cards with save, discount/New badges and Add to Cart, and a mobile bottom tab bar (Home, Categories, Deals, Orders, Account).

Owner decisions (2026-12-06):
- Orange buttons and badges use **white text**, as in the designs. Contrast is 2.6:1, below WCAG AA for small text; accepted by the owner.
- The "Preview: sample catalogue" banner is removed from the storefront. Sample products still use the brand "Sample brand" and `SAMPLE-` SKUs, and exist only on preview deployments.
- Orange text links ("View All") use the darker `orange-700` (#c25700, 4.5:1).

Real product photos come from the catalogue (`product_images`) once products are published.

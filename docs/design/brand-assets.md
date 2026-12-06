# Brand asset provenance

| Asset | Status | Location |
|---|---|---|
| Approved logo (navy/orange shopping bag with motion lines + wordmark) | **Missing**: not in the repository | to be added under `public/brand/` |
| Approved favicon | **Missing** | to be added under `public/brand/`; then replace `src/app/icon.svg` |
| Temporary wordmark | In use since Phase 1: text "ESPR." in navy with an orange full stop, tagline SHOP • ORDER • RECEIVE | `src/components/layout/brand-mark.tsx` |
| Temporary icon | In use since Phase 1: navy rounded square, white "E", orange dot | `src/app/icon.svg` |

DESIGN_SYSTEM.md forbids redrawing the approved logo, so no imitation of it was created. To finish branding, the owner uploads the approved SVG files (logo, favicon, optional white variant) to `public/brand/` (GitHub web upload works from a phone); the agent then swaps them into `BrandMark` and the icon in one small PR.

Product photography: none approved yet. Product cards show a neutral "Photo coming soon" placeholder; no stock or generated imagery is used.

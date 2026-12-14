# Brand asset provenance

> Binding standard: `HUG_CHOICE_DESIGN_CONSTITUTION.md` (repository root, owner-adopted 2026-12-14). Brand rules here are its approved implementation.

| Asset | Status | Location |
|---|---|---|
| Approved logo (navy/orange shopping bag with motion lines + wordmark) | **In use** (owner supplied SVG, 2026-12-06). Used as-is: never redrawn, recoloured or stretched | `public/brand/espr-logo.svg`, used only by `src/components/layout/brand-mark.tsx` |
| Approved favicon | **In use** (owner supplied SVG, 2026-12-06) | `public/brand/espr-favicon.svg` (linked from `src/config/brand.ts`) |
| App icons (PNG) | Rendered from the approved favicon on white: Apple touch icon 180 px, PWA 192/512 px and maskable 512 px | `public/brand/espr-apple-icon.png`, `public/brand/icon-*.png` |
| Monochrome logo (white) | Same paths as the approved logo, fills set to white (2026-12-07); replaces the CSS colour filter in the footer and sign-in panel | `public/brand/espr-logo-white.svg` |
| Hug Choice LLC logo set | Draft (2026-12-07), from the owner's supplied image; see `docs/design/hugchoice/README.md` | `public/brand/hugchoice/` |
| ESPR Ghana archive | Permanent (2026-12-07) | `design-archive/ESPR-Ghana/` |
| Home banner photography | **Interim** (2026-12-06): cut from the owner's approved mockups (desktop and mobile hero). `hero-desktop-plain.webp` is the same photo cropped to remove the ESPR orange swoosh, used for other brands | `public/preview/hero-desktop.webp`, `public/preview/hero-desktop-plain.webp`, `public/preview/hero-mobile.webp` |
| Starter product photos | **In use** (2026-12-06): 20 genuine photographs from Unsplash (Unsplash License: free commercial use, no attribution required; credits below). Not AI-generated. Used by the starter catalogue (production included) until real products are published | `public/preview/products/*.jpg` (800×800) |

Approved designs (owner, 2026-12-06): mobile home (iPhone and Android variants) and desktop home. The storefront follows them: header with main navigation and "Deliver to", category sidebar, search with Search button, hero carousel, trust strip, product cards with save, discount/New badges and Add to Cart, and a mobile bottom tab bar (Home, Categories, Deals, Orders, Account).

Owner decisions (2026-12-06):
- Orange buttons and badges use **white text**, as in the designs. Contrast is 2.6:1, below WCAG AA for small text; accepted by the owner.
- The "Preview: sample catalogue" banner is removed from the storefront. Starter products (owner decision, 2026-12-06) show on the live site without any "demo" or "sample" label, `ESPR-` SKUs, no brand. Checkout stays locked until payments are on. They disappear once real products are published.
- Orange text links ("View All") use the darker `orange-700` (#c25700, 4.5:1).

Real product photos come from the catalogue (`product_images`) once products are published; category photos from `categories.image_path`.

## Starter photo credits (Unsplash)
No third-party brand marks are visible in the starter photos.

| File | Source |
|---|---|
| `wireless-headphones.jpg` | [photo-1505740420928-5e560c06d30e](https://images.unsplash.com/photo-1505740420928-5e560c06d30e) |
| `smartphone.jpg` | [photo-1598327105666-5b89351aff97](https://images.unsplash.com/photo-1598327105666-5b89351aff97) |
| `laptop.jpg` | [photo-1496181133206-80ce9b88a853](https://images.unsplash.com/photo-1496181133206-80ce9b88a853) |
| `smart-watch.jpg` | [photo-1546868871-7041f2a55e12](https://images.unsplash.com/photo-1546868871-7041f2a55e12) |
| `fabric-sofa.jpg` | [photo-1555041469-a586c61ea9bc](https://images.unsplash.com/photo-1555041469-a586c61ea9bc) |
| `table-lamp.jpg` | [photo-1507473885765-e6ed057f782c](https://images.unsplash.com/photo-1507473885765-e6ed057f782c) |
| `casserole-pot.jpg` | [photo-1590794056226-79ef3a8147e1](https://images.unsplash.com/photo-1590794056226-79ef3a8147e1) |
| `bedsheet-set.jpg` | [photo-1522771739844-6a9f6d5f14af](https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af) |
| `chambray-shirt.jpg` | [photo-1596755094514-f87e34085b2c](https://images.unsplash.com/photo-1596755094514-f87e34085b2c) |
| `print-dress.jpg` | [photo-1572804013309-59a88b7e92f1](https://images.unsplash.com/photo-1572804013309-59a88b7e92f1) |
| `canvas-sneakers.jpg` | [photo-1525966222134-fcfa99b8ae77](https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77) |
| `canvas-backpack.jpg` | [photo-1553062407-98eeb64c6a62](https://images.unsplash.com/photo-1553062407-98eeb64c6a62) |
| `lipstick.jpg` | [photo-1625093742435-6fa192b6fb10](https://images.unsplash.com/photo-1625093742435-6fa192b6fb10) |
| `perfume.jpg` | [photo-1588405748880-12d1d2a59f75](https://images.unsplash.com/photo-1588405748880-12d1d2a59f75) |
| `body-cream.jpg` | [photo-1619451334792-150fd785ee74](https://images.unsplash.com/photo-1619451334792-150fd785ee74) |
| `face-serum.jpg` | [photo-1608571423902-eed4a5ad8108](https://images.unsplash.com/photo-1608571423902-eed4a5ad8108) |
| `rice.jpg` | [photo-1586201375761-83865001e31c](https://images.unsplash.com/photo-1586201375761-83865001e31c) |
| `olive-oil.jpg` | [photo-1474979266404-7eaacbcd87c5](https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5) |
| `tomatoes.jpg` | [photo-1546094096-0df4bcaaa337](https://images.unsplash.com/photo-1546094096-0df4bcaaa337) |
| `coffee.jpg` | [photo-1610889556528-9a770e32642f](https://images.unsplash.com/photo-1610889556528-9a770e32642f) |

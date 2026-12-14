# Hug Choice LLC — brand guide (owner-approved 2026-12-07; updated 2026-12-08)

> Binding standard: `HUG_CHOICE_DESIGN_CONSTITUTION.md` (repository root, owner-adopted 2026-12-14). Brand rules here are its approved implementation.

The owner's decision on 2026-12-07: the company is now **Hug Choice LLC**, registered in the USA and selling to the US market first. It may move to Ghana later; the ESPR Ghana identity is archived in `design-archive/ESPR-Ghana/`.

## Name
- **Registered company name (owner):** Hug Choice LLC. Used in policies and the footer copyright.
- **Store name on the site:** Hug Choice.
- **Logo artwork:** reads **"Hugchoice llc"** (one word, lower-case "llc"). The owner confirmed on 2026-12-08 that **Hug Choice LLC** is the company name, so all text uses "Hug Choice LLC". The artwork is kept as supplied, because we do not edit the logo. A designer can update the ribbon lettering if the owner wants it to match.

## Logo files (`public/brand/hugchoice/`)

All files are made from the single image supplied: a phone screenshot, cropped to 1020 × 680. We did not redraw, recolour or reshape the logo.

| File | Use | How it was made |
|---|---|---|
| `hugchoice-logo.png` (754 × 419) | Full-colour logo, transparent background | The white background was removed, and edges were softened so the logo sits cleanly on any colour. The white "Hugchoice llc" lettering inside the ribbon was kept. |
| `hugchoice-logo.svg` | Header logo | The PNG above inside an SVG frame. **Not true vector artwork.** |
| `hugchoice-logo-white.png` / `.svg` | Monochrome logo for the footer and dark panels | All colour is turned white. The ribbon lettering and the thin gaps are cut out, so the background shows through them. |
| `hugchoice-mark.png` (512) | "HC" letters for small spaces | The top of the logo (the letters H and C) on a transparent background. |
| `hugchoice-favicon.ico` (16/32/48/64) | Browser tab icon | **Owner-supplied** (2026-12-08), unchanged. |
| `hugchoice-apple-icon.png` (180) and `hugchoice-icon-192.png`, `-512.png`, `-maskable-512.png` | Phone home screen and installed-app icons | Resized from the owner's 512 px favicon. The apple and maskable icons are placed on white; the maskable one is at 80% to stay inside the safe zone. |
| `../../docs/design/hugchoice/hugchoice-logo-source.png` | The supplied image, cropped | Unchanged pixels. |

### Owner's brand pack (2026-12-08)
Kept unchanged in `docs/design/hugchoice/originals/`: `hugchoice-logo.svg`, `hugchoice-logo.png` (472 × 258), `hugchoice-favicon.svg`, `hugchoice-favicon.png` (512) and `hugchoice-favicon.ico`.

What we found:
- **Logo and favicon SVGs:** each wraps a PNG image. They are not vector drawings.
- **`hugchoice-logo-vector-traced.svg`:** an automatic trace that broke the shapes into fragments. We did not use or keep it.
- **Logo PNG:** smaller than the 754 px version the site already uses, so the site keeps its own copy. Both come from the same artwork.
- **Favicon:** adopted, because it fills the icon square better than our HC-letters crop.

### Still needed from the owner or designer
1. **Original vector logo** (SVG, AI or EPS) **from the designer's source file**. The SVGs supplied on 2026-12-08 also wrap images. A real vector file is made of paths and stays sharp at any size.
2. **High-resolution master** (at least 3000 px wide, transparent PNG). The largest version we can honestly make from a phone screenshot is 754 px. We do not upscale, because that would invent detail.
3. **A square icon mark** designed for small sizes. The HC letters are wide, so the tab icon is small and thin.
4. ~~Confirmation of the spelling~~: done 2026-12-08, Hug Choice LLC.

## Colours

**The logo is the source of truth (constitution section 2, revision 2, owner 2026-12-14).** Values were measured from the logo files in `public/brand/hugchoice/` (median of each hue family across the full-colour logo, the white logo and the app icon). They replace the earlier approximations (`#0A1A4F`, `#0038A8`, `#D7141A`). Every pairing below meets WCAG 2.2 AA.

| Token | Hex | Role | Derivation | Contrast |
|---|---|---|---|---|
| `brand-navy` | `#011456` | Logo reference | Measured | |
| `brand-blue` | `#013EAF` | Logo reference | Measured | |
| `brand-red` | `#F01614` | Logo reference (artwork only) | Measured | white text 4.35:1, so not for buttons |
| `brand-sky` | `#0C7BEE` | Logo reference | Measured (90th percentile of the blue family) | |
| `navy` (primary) | `#011456` | Headings, navigation, footer, dark panels | = brand-navy | 17.0:1 on white |
| `navy-700` | `#012375` | Hover on dark buttons | navy, lighter | |
| `navy-50` | `#EBF0F9` | Selected states, light panels | navy tint | |
| `royal` (secondary) | `#013EAF` | Banner gradient, section bars, footer sweep | = brand-blue | 9.1:1 |
| `accent` | `#D81412` | Main buttons, badges, highlights | brand-red darkened 10% | white text 5.21:1 |
| `accent-600` | `#B9110F` | Hover on red buttons | accent, darker | 6.67:1 |
| `accent-700` | `#A80F0E` | Red text on white | accent, darker | 7.67:1 |
| `accent-50` | `#FEECEC` | Light red tint | accent tint | |
| `complementary` | `#0C7BEE` | Complementary highlight (large areas, icons) | = brand-sky | |
| `complementary-700` | `#0A62BE` | Complementary as text on white | brand-sky, darker | 5.99:1 |

Neutral and semantic colours (surface, canvas, ink, muted, line, line-strong, success, warning, danger, star) are used only for readability, accessibility and feedback; see `DESIGN_SYSTEM.md`. Type stays the system sans-serif stack.

## Usage
- The header shows the full-colour logo on white. The footer and dark panels show the white monochrome logo.
- Never stretch the logo, add effects or place it on a busy photo.
- Red is for actions (Add to Cart, Buy Now, Search) and small highlights. Navy is for structure and text. Royal blue is for large decorative areas such as the banner gradient and footer sweep.
- Code uses colour roles (`navy`, `royal`, `accent`, `complementary`), not brand names or raw values. Tokens: `src/styles/globals.css` (Tailwind utilities) and `src/config/design-tokens.ts` (emails, Stripe, metadata). New colours or changes need owner approval; the logo is never recoloured or redrawn.

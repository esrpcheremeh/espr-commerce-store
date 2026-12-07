# Hug Choice LLC — brand guide (draft for owner approval, 2026-12-07)

The owner's decision on 2026-12-07: the company is now **Hug Choice LLC**, registered in the USA and selling to the US market first. It may move to Ghana later; the ESPR Ghana identity is archived in `design-archive/ESPR-Ghana/`.

## Name
- **Registered company name (owner):** Hug Choice LLC. Used in policies and the footer copyright.
- **Store name on the site:** Hug Choice.
- **Logo artwork:** reads **"Hugchoice llc"** (one word, lower-case "llc"). This differs from the registered name. The owner should confirm which spelling is correct. If the registration says "Hug Choice LLC", the designer should update the artwork, because we do not edit the logo.

## Logo files (`public/brand/hugchoice/`)

All files are made from the single image supplied: a phone screenshot, cropped to 1020 × 680. We did not redraw, recolour or reshape the logo.

| File | Use | How it was made |
|---|---|---|
| `hugchoice-logo.png` (754 × 419) | Full-colour logo, transparent background | The white background was removed, and edges were softened so the logo sits cleanly on any colour. The white "Hugchoice llc" lettering inside the ribbon was kept. |
| `hugchoice-logo.svg` | Header logo | The PNG above inside an SVG frame. **Not true vector artwork.** |
| `hugchoice-logo-white.png` / `.svg` | Monochrome logo for the footer and dark panels | All colour is turned white. The ribbon lettering and the thin gaps are cut out, so the background shows through them. |
| `hugchoice-mark.png` (512) | "HC" letters for small spaces | The top of the logo (the letters H and C) on a transparent background. |
| `hugchoice-favicon.ico` (16/32/48) | Browser tab icon | From the HC mark. |
| `hugchoice-apple-icon.png` (180) and `hugchoice-icon-192.png`, `-512.png`, `-maskable-512.png` | Phone home screen and installed-app icons | From the HC mark, on white. |
| `../../docs/design/hugchoice/hugchoice-logo-source.png` | The supplied image, cropped | Unchanged pixels. |

### Still needed from the owner or designer
1. **Original vector logo** (SVG, AI or EPS). The current SVG wraps a 754-pixel image, so it can't scale up cleanly for print, banners or large screens.
2. **High-resolution master** (at least 3000 px wide, transparent PNG). The largest version we can honestly make from a phone screenshot is 754 px. We do not upscale, because that would invent detail.
3. **A square icon mark** designed for small sizes. The HC letters are wide, so the tab icon is small and thin.
4. **Confirmation of the spelling** (see "Name" above).

## Colours

Sampled from the logo. Every pairing meets WCAG 2.2 AA.

| Token | Hex | Role | Contrast |
|---|---|---|---|
| `navy` | `#0A1A4F` | Headings, navigation, footer, dark panels (deep navy from the ribbon shading) | 16.5:1 on white |
| `navy-700` | `#13277A` | Hover on dark buttons | 13.1:1 |
| `navy-50` | `#E8EDF9` | Light tint for selected states and panels | navy text on it: 14.1:1 |
| `royal` | `#0038A8` | Royal blue from the "H" and the ribbon. Used for the banner gradient and the footer sweep | 9.9:1 |
| `accent` | `#D7141A` | Red from the "C". Used for main buttons, badges and highlights | white text on it: 5.2:1 |
| `accent-600` | `#B81016` | Hover on red buttons | 6.7:1 |
| `accent-700` | `#A50E13` | Red text on white (links like "View All") | 7.9:1 |
| `accent-50` | `#FDECEC` | Light red tint | |

Neutral colours (canvas, ink, muted, line, success, danger and warning) are the same as before. Type stays the system sans-serif stack.

## Usage
- The header shows the full-colour logo on white. The footer and dark panels show the white monochrome logo.
- Never stretch the logo, add effects or place it on a busy photo.
- Red is for actions (Add to Cart, Buy Now, Search) and small highlights. Navy is for structure and text. Royal blue is for large decorative areas such as the banner gradient and footer sweep.
- Code uses colour roles (`navy`, `royal`, `accent`), not brand names. The active brand sets the values (`src/config/brand.ts` and `[data-brand]` in `src/styles/globals.css`).

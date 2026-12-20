import { BRAND } from "./brand";
import { colorsFor } from "./design-tokens";
import { SITE } from "./site";

const C = colorsFor(BRAND.id);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Absolute address of the email logo (PNG: email apps do not show SVG). */
export const EMAIL_LOGO_URL = `${SITE.url}${BRAND.logo.email}`;

/**
 * Header row shared by every store email: the official ESPR logo on white (constitution Annex E),
 * with the store name as its text alternative for email apps that block pictures.
 */
export function emailHeaderRow(storeName: string): string {
  const w = 180;
  const h = Math.round((w * BRAND.logo.height) / BRAND.logo.width);
  return `<tr><td style="background:${C.surface};border-radius:12px 12px 0 0;border-bottom:3px solid ${C.navy};padding:16px 24px"><img src="${esc(EMAIL_LOGO_URL)}" width="${w}" height="${h}" alt="${esc(storeName)}" style="display:block;border:0;outline:none;text-decoration:none;height:${h}px;width:${w}px;font:700 18px Arial,Helvetica,sans-serif;color:${C.navy}"></td></tr>`;
}

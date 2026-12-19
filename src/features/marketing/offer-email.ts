/**
 * Marketing emails (pure): an offer the owner writes, or one reminder about an unfinished checkout.
 * Every email names the store, carries a working unsubscribe link and the mailing address (US
 * CAN-SPAM), and never invents prices or offers: offer text is the owner's own words.
 */
import { BRAND } from "@/config/brand";
import { colorsFor } from "@/config/design-tokens";
import type { CartItemSummary } from "./reminders";

const C = colorsFor(BRAND.id);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export type OfferEmailBase = { storeName: string; siteUrl: string; name: string | null; unsubscribeUrl: string; mailingAddress: string; contactEmail: string };
export type BuiltEmail = { subject: string; text: string; html: string };

export const OFFER_SUBJECT_MAX = 120;
export const OFFER_MESSAGE_MAX = 3000;

/** Why an offer cannot be sent as written, or null. */
export function offerProblem(subject: string, message: string): string | null {
  if (subject.trim().length < 3) return "Add a subject.";
  if (subject.length > OFFER_SUBJECT_MAX) return `Keep the subject under ${OFFER_SUBJECT_MAX} characters.`;
  if (message.trim().length < 10) return "Add a message.";
  if (message.length > OFFER_MESSAGE_MAX) return `Keep the message under ${OFFER_MESSAGE_MAX} characters.`;
  return null;
}

/** Store links only: a path on this site, e.g. /deals or /products/smart-tv. */
export function storeLink(siteUrl: string, path: string | undefined): string {
  const base = siteUrl.replace(/\/$/, "");
  return path && /^\/[A-Za-z0-9/_?=&.-]*$/.test(path) && !path.startsWith("//") ? `${base}${path}` : `${base}/deals`;
}

const first = (name: string | null) => name?.trim().split(/\s+/)[0]?.slice(0, 40) || null;

function layout(b: OfferEmailBase, subject: string, paragraphs: string[], button: { label: string; url: string }, why: string): BuiltEmail {
  const greeting = first(b.name) ? `Hi ${first(b.name)},` : "Hello,";
  const text = [greeting, "", ...paragraphs.flatMap((p) => [p, ""]), `${button.label}: ${button.url}`, "", `Questions? Reply to this email or write to ${b.contactEmail}.`, "", b.storeName, "", "--", why, `Unsubscribe: ${b.unsubscribeUrl}`, `${b.storeName}, ${b.mailingAddress}`].join("\n");
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;background:${C.canvas}">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.canvas}"><tr><td align="center" style="padding:24px 12px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${C.surface};border:1px solid ${C.line};border-radius:12px">
      <tr><td style="background:${C.navy};border-radius:12px 12px 0 0;padding:16px 24px;font:700 18px Arial,Helvetica,sans-serif;color:${C.surface}">${esc(b.storeName)}</td></tr>
      <tr><td style="padding:24px;font:15px/1.6 Arial,Helvetica,sans-serif;color:${C.ink}">
        <p style="margin:0 0 12px">${esc(greeting)}</p>
        ${paragraphs.map((p) => `<p style="margin:0 0 12px">${esc(p).replace(/\n/g, "<br>")}</p>`).join("\n        ")}
        <p style="margin:20px 0"><a href="${esc(button.url)}" style="display:inline-block;background:${C.accent};color:${C.surface};font:700 15px Arial,Helvetica,sans-serif;text-decoration:none;padding:12px 20px;border-radius:8px">${esc(button.label)}</a></p>
        <p style="margin:0;font-size:13px;color:${C.muted}">Questions? Reply to this email or write to <a href="mailto:${esc(b.contactEmail)}" style="color:${C.navy}">${esc(b.contactEmail)}</a>.</p>
      </td></tr>
      <tr><td style="padding:16px 24px;border-top:1px solid ${C.line};font:12px/1.5 Arial,Helvetica,sans-serif;color:${C.muted}">
        ${esc(why)} <a href="${esc(b.unsubscribeUrl)}" style="color:${C.muted}">Unsubscribe</a>.<br>${esc(b.storeName)}, ${esc(b.mailingAddress)}
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
  return { subject, text, html };
}

/** The owner's offer: their subject and message, a button to a page on the store. */
export function buildOfferEmail(b: OfferEmailBase & { subject: string; message: string; buttonLabel?: string; buttonPath?: string }): BuiltEmail {
  const paragraphs = b.message.trim().split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return layout(b, b.subject.trim(), paragraphs, { label: b.buttonLabel?.trim() || "Shop now", url: storeLink(b.siteUrl, b.buttonPath) },
    `You're receiving this because you signed up for ${b.storeName} emails.`);
}

/** One friendly reminder about items left at checkout. */
export function buildCheckoutReminderEmail(b: OfferEmailBase & { cart: CartItemSummary[] }): BuiltEmail {
  const items = b.cart.map((c) => (c.quantity > 1 ? `${c.quantity} × ${c.name}` : c.name));
  const list = items.length <= 2 ? items.join(" and ") : `${items.slice(0, 2).join(", ")} and ${items.length - 2} more`;
  const paragraphs = [
    items.length ? `You left ${list} in your cart at ${b.storeName}.` : `You started an order at ${b.storeName} but didn't finish it.`,
    "If something went wrong or you have a question, just reply. We're happy to help.",
  ];
  return layout(b, "You left something in your cart", paragraphs, { label: "Return to your cart", url: storeLink(b.siteUrl, "/cart") },
    `You're receiving this because you asked for emails at ${b.storeName} checkout. This is the only reminder we send for this cart.`);
}

/**
 * Post-delivery review request email (DESIGN_SYSTEM.md "Review request email"). Pure: builds the
 * subject, plain text and HTML from real order data. It asks for an honest review of each product
 * the customer received and has not reviewed yet. No incentives, no steering towards positive
 * reviews, no offers: a plain request.
 */
export type ReviewRequestEmailInput = {
  storeName: string;
  siteUrl: string;
  /** Customer's name from their profile; the first word is used. */
  fullName: string | null;
  orderNumber: string;
  items: { name: string; slug: string }[];
  unsubscribeUrl: string;
  /** Business mailing address for the footer. */
  mailingAddress: string;
  contactEmail: string;
};

export type BuiltEmail = { subject: string; text: string; html: string };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export function firstName(fullName: string | null): string | null {
  const first = fullName?.trim().split(/\s+/)[0];
  return first ? first.slice(0, 40) : null;
}

/** Link to the product's Reviews tab; signing in brings the customer back to it. */
export function reviewLink(siteUrl: string, slug: string): string {
  return `${siteUrl.replace(/\/$/, "")}/products/${encodeURIComponent(slug)}#reviews`;
}

export function buildReviewRequestEmail(input: ReviewRequestEmailInput): BuiltEmail {
  const name = firstName(input.fullName);
  const greeting = name ? `Hi ${name},` : "Hello,";
  const one = input.items.length === 1;
  const subject = one ? `How is your ${input.items[0]!.name}?` : `How are your ${input.storeName} products?`;
  const intro = `Your order ${input.orderNumber} was delivered a few days ago. We hope you're enjoying ${one ? "it" : "them"}.`;
  const ask = `Would you take a minute to review ${one ? "it" : "what you bought"}? Good or bad, an honest review helps other shoppers choose. It appears with a "Verified purchase" label because you bought it from us.`;
  const footer = `You received this because you bought from ${input.storeName}. We send one review request per order.`;

  const text = [
    greeting,
    "",
    intro,
    ask,
    "",
    ...input.items.map((i) => `Review ${i.name}: ${reviewLink(input.siteUrl, i.slug)}`),
    "",
    "Sign in with the account you ordered with so your review shows as a verified purchase.",
    `Questions about your order? Reply to this email or write to ${input.contactEmail}.`,
    "",
    `Thank you,`,
    input.storeName,
    "",
    "--",
    footer,
    `Unsubscribe from review requests: ${input.unsubscribeUrl}`,
    `${input.storeName}, ${input.mailingAddress}`,
  ].join("\n");

  const button = (i: { name: string; slug: string }) => `
        <tr><td style="padding:10px 0;border-top:1px solid #dce3ea">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
            <td style="font:600 15px/1.4 Arial,Helvetica,sans-serif;color:#0a1a4f;padding-right:12px">${esc(i.name)}</td>
            <td align="right" style="white-space:nowrap"><a href="${esc(reviewLink(input.siteUrl, i.slug))}" style="display:inline-block;background:#d7141a;color:#ffffff;font:700 14px Arial,Helvetica,sans-serif;text-decoration:none;padding:10px 16px;border-radius:8px">Write a review</a></td>
          </tr></table>
        </td></tr>`;

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;background:#f6f8fa">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f8fa"><tr><td align="center" style="padding:24px 12px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #dce3ea;border-radius:12px">
      <tr><td style="background:#0a1a4f;border-radius:12px 12px 0 0;padding:16px 24px;font:700 18px Arial,Helvetica,sans-serif;color:#ffffff">${esc(input.storeName)}</td></tr>
      <tr><td style="padding:24px;font:15px/1.6 Arial,Helvetica,sans-serif;color:#172536">
        <p style="margin:0 0 12px">${esc(greeting)}</p>
        <p style="margin:0 0 12px">${esc(intro)}</p>
        <p style="margin:0 0 16px">${esc(ask)}</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${input.items.map(button).join("")}
        </table>
        <p style="margin:16px 0 0;font-size:13px;color:#526274">Sign in with the account you ordered with so your review shows as a verified purchase. Questions about your order? Reply to this email or write to <a href="mailto:${esc(input.contactEmail)}" style="color:#0a1a4f">${esc(input.contactEmail)}</a>.</p>
        <p style="margin:16px 0 0">Thank you,<br>${esc(input.storeName)}</p>
      </td></tr>
      <tr><td style="padding:16px 24px;border-top:1px solid #dce3ea;font:12px/1.5 Arial,Helvetica,sans-serif;color:#526274">
        ${esc(footer)} <a href="${esc(input.unsubscribeUrl)}" style="color:#526274">Unsubscribe from review requests</a>.<br>${esc(input.storeName)}, ${esc(input.mailingAddress)}
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;

  return { subject, text, html };
}

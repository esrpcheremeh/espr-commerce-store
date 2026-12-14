/**
 * Order receipt email (sent when the customer asks for it at checkout). Pure: builds the subject,
 * plain text and HTML from the same receipt summary as the receipt page (receipt.ts), so the email
 * and the page always agree. Transactional only: no offers.
 */
import { BRAND } from "@/config/brand";
import { colorsFor } from "@/config/design-tokens";
import { formatMoney, lineTotal } from "@/lib/money/format";
import type { LocalOrder } from "./local-orders";
import type { ReceiptSummary } from "./receipt";
import type { BuiltEmail } from "@/features/reviews/request-email";

const C = colorsFor(BRAND.id);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export type ReceiptEmailInput = {
  storeName: string;
  order: Pick<LocalOrder, "number" | "name" | "lines" | "createdAt">;
  summary: ReceiptSummary;
  /** "Mon, Dec 21 – Fri, Dec 25" (policy business days), or null when not shipping yet. */
  arrives: string | null;
  /** Private order link (status and receipt), or the store's order page. */
  orderUrl: string;
  placedAt: string;
  contactEmail: string;
  returnsDays: number;
};

export function buildReceiptEmail(i: ReceiptEmailInput): BuiltEmail {
  const first = i.order.name.trim().split(/\s+/)[0]?.slice(0, 40);
  const subject = `Your ${i.storeName} receipt for order ${i.order.number}`;
  const money = (c: bigint, free?: boolean) => (free ? "Free" : formatMoney(c));
  const items = i.order.lines.map((l) => ({ name: `${l.productName} (${l.variantName})`, qty: l.quantity, amount: formatMoney(lineTotal(l.pricePesewas, l.quantity)) }));
  const text = [
    first ? `Hi ${first},` : "Hello,",
    "",
    `Thank you for your order. Here is your receipt.`,
    "",
    `Order ${i.order.number}${i.summary.receiptNo ? ` · Receipt ${i.summary.receiptNo}` : ""}`,
    `Placed ${i.placedAt}`,
    "",
    ...items.map((x) => `${x.name} × ${x.qty}  ${x.amount}`),
    "",
    ...i.summary.rows.map((r) => `${r.label}: ${money(r.cents, r.free)}`),
    `${i.summary.totalLabel}: ${formatMoney(i.summary.total)}`,
    `Payment: ${i.summary.payment} (${i.summary.status})`,
    ...(i.arrives ? ["", `Estimated delivery: ${i.arrives}`] : []),
    "",
    `Track your order and see this receipt: ${i.orderUrl}`,
    "",
    `Returns within ${i.returnsDays} days (see our return policy). Keep this receipt for warranty claims.`,
    `Questions? Reply to this email or write to ${i.contactEmail}.`,
    "",
    i.storeName,
  ].join("\n");

  const row = (label: string, value: string, strong = false) =>
    `<tr><td style="padding:4px 0;font:${strong ? "700 16px" : "14px"} Arial,Helvetica,sans-serif;color:${C.ink}">${esc(label)}</td><td align="right" style="padding:4px 0;font:${strong ? "700 16px" : "14px"} Arial,Helvetica,sans-serif;color:${C.ink}">${esc(value)}</td></tr>`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;background:${C.canvas}">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.canvas}"><tr><td align="center" style="padding:24px 12px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${C.surface};border:1px solid ${C.line};border-radius:12px">
      <tr><td style="background:${C.navy};border-radius:12px 12px 0 0;padding:16px 24px;font:700 18px Arial,Helvetica,sans-serif;color:${C.surface}">${esc(i.storeName)}</td></tr>
      <tr><td style="padding:24px;font:15px/1.6 Arial,Helvetica,sans-serif;color:${C.ink}">
        <p style="margin:0 0 4px">${esc(first ? `Hi ${first},` : "Hello,")}</p>
        <p style="margin:0 0 16px">Thank you for your order. Here is your receipt.</p>
        <p style="margin:0;font-size:13px;color:${C.muted}">Order ${esc(i.order.number)}${i.summary.receiptNo ? ` · Receipt ${esc(i.summary.receiptNo)}` : ""} · ${esc(i.placedAt)}</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;border-top:1px solid ${C.line}">
          ${items.map((x) => row(`${x.name} × ${x.qty}`, x.amount)).join("")}
        </table>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;border-top:1px solid ${C.line}">
          ${i.summary.rows.map((r) => row(r.label, money(r.cents, r.free))).join("")}
          ${row(i.summary.totalLabel, formatMoney(i.summary.total), true)}
        </table>
        <p style="margin:8px 0 0;font-size:13px;color:${C.muted}">${esc(i.summary.payment)} · ${esc(i.summary.status)}</p>
        ${i.arrives ? `<p style="margin:12px 0 0">Estimated delivery: <strong>${esc(i.arrives)}</strong></p>` : ""}
        <p style="margin:20px 0 0"><a href="${esc(i.orderUrl)}" style="display:inline-block;background:${C.accent};color:${C.surface};font:700 14px Arial,Helvetica,sans-serif;text-decoration:none;padding:12px 18px;border-radius:8px">Track your order</a></p>
      </td></tr>
      <tr><td style="padding:16px 24px;border-top:1px solid ${C.line};font:12px/1.5 Arial,Helvetica,sans-serif;color:${C.muted}">
        Returns within ${i.returnsDays} days (see our return policy). Keep this receipt for warranty claims. Questions? Reply to this email or write to <a href="mailto:${esc(i.contactEmail)}" style="color:${C.navy}">${esc(i.contactEmail)}</a>.
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
  return { subject, text, html };
}

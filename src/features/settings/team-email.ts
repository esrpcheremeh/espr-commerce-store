/**
 * Team emails (owner 2026-12-20): an invite to join the dashboard, or a note that an existing
 * account was given access. Pure: builds subject, text and HTML. No offers or tracking.
 */
import { BRAND } from "@/config/brand";
import { colorsFor } from "@/config/design-tokens";
import type { BuiltEmail } from "@/features/reviews/request-email";

const C = colorsFor(BRAND.id);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export type TeamEmailInput = { kind: "invite" | "added"; storeName: string; roleName: string; url: string; invitedBy: string | null };

export function buildTeamEmail(i: TeamEmailInput): BuiltEmail {
  const invite = i.kind === "invite";
  const subject = invite ? `You're invited to the ${i.storeName} dashboard` : `You now have access to the ${i.storeName} dashboard`;
  const by = i.invitedBy ? ` by ${i.invitedBy}` : "";
  const lead = invite
    ? `You have been invited${by} to help run ${i.storeName} as ${i.roleName}.`
    : `Your ${i.storeName} account was given ${i.roleName} access to the store dashboard${by}.`;
  const how = invite
    ? "Open the link below and sign in or create an account with this email address. The link works once and expires in 7 days."
    : "Sign in with your usual email and password to open the dashboard.";
  const button = invite ? "Join the team" : "Open the dashboard";
  const text = ["Hello,", "", lead, "", how, "", `${button}: ${i.url}`, "", `If you were not expecting this, you can ignore this email.`, "", i.storeName].join("\n");
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;background:${C.canvas}">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.canvas};padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:${C.surface};border:1px solid ${C.line};border-radius:12px">
      <tr><td style="background:${C.navy};border-radius:12px 12px 0 0;padding:16px 24px;font:700 18px Arial,Helvetica,sans-serif;color:${C.surface}">${esc(i.storeName)}</td></tr>
      <tr><td style="padding:24px;font:15px/1.5 Arial,Helvetica,sans-serif;color:${C.ink}">
        <p style="margin:0 0 12px">Hello,</p>
        <p style="margin:0 0 12px">${esc(lead)}</p>
        <p style="margin:0 0 20px">${esc(how)}</p>
        <p style="margin:0 0 20px"><a href="${esc(i.url)}" style="display:inline-block;background:${C.accent};color:${C.surface};text-decoration:none;font-weight:700;padding:12px 20px;border-radius:8px">${esc(button)}</a></p>
        <p style="margin:0;font-size:13px;color:${C.muted}">If you were not expecting this, you can ignore this email.</p>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
  return { subject, text, html };
}

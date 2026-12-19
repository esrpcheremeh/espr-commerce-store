import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { SITE } from "@/config/site";
import type { AdminContext } from "@/server/auth/viewer";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { emailCredentials, emailStatus } from "@/server/config/email";
import { buildCheckoutReminderEmail, buildOfferEmail, type BuiltEmail } from "../offer-email";
import { offersUnsubscribeToken } from "../offers-unsubscribe-token";
import { parseCartSummary } from "../reminders";

/** Gmail allows about 500 emails a day from one account; keep a margin for receipts and reviews. */
export const OFFER_BATCH = 400;

type Live = Extract<AdminContext, { mode: "live" }>;
export type SendResult = { ok: boolean; message: string };

/** What still blocks sending, in the owner's words; empty when ready. Admin only. */
export function sendingBlockers(): string[] {
  const s = emailStatus();
  const out: string[] = [];
  if (s.appPassword !== "set") out.push("the store Gmail app password (GMAIL_APP_PASSWORD in Vercel)");
  if (s.cronSecret !== "set") out.push("CRON_SECRET in Vercel");
  if (s.databaseKey !== "set") out.push("SUPABASE_SECRET_KEY in Vercel");
  if (!s.mailingAddress) out.push("a mailing address for the email footer (US law requires one)");
  return out;
}

function links(contactId: string, secret: string) {
  const t = encodeURIComponent(offersUnsubscribeToken(contactId, secret));
  return { page: `${SITE.url}/unsubscribe/offers?t=${t}`, oneClick: `${SITE.url}/api/email/offers-unsubscribe?t=${t}` };
}

async function deliver(transport: Transporter, from: string, to: string, email: BuiltEmail, oneClick: string) {
  await transport.sendMail({
    from: { name: SITE.name, address: from }, to, subject: email.subject, text: email.text, html: email.html,
    headers: { "List-Unsubscribe": `<${oneClick}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  });
}

/** Sends the owner's offer to everyone subscribed by email (up to OFFER_BATCH per send). */
export async function sendOffer(ctx: Live, input: { subject: string; message: string; buttonLabel?: string; buttonPath?: string }): Promise<SendResult> {
  const creds = emailCredentials();
  if (!creds) return { ok: false, message: "Email sending is not set up yet." };
  const { data, error } = await ctx.supabase.from("marketing_contacts").select("id,email,name").not("email", "is", null).is("unsubscribed_at", null)
    .order("last_contacted_at", { ascending: true, nullsFirst: true }).limit(OFFER_BATCH);
  if (error) return { ok: false, message: "Could not load subscribers. Please try again." };
  if (!data?.length) return { ok: false, message: "No one is subscribed yet." };
  const transport = nodemailer.createTransport({ service: "gmail", auth: { user: creds.user, pass: creds.appPassword } });
  let sent = 0, failed = 0;
  for (const c of data) {
    const l = links(c.id, creds.cronSecret);
    const email = buildOfferEmail({ storeName: SITE.name, siteUrl: SITE.url, name: c.name, unsubscribeUrl: l.page, mailingAddress: creds.mailingAddress, contactEmail: SITE.email, ...input });
    try {
      await deliver(transport, creds.user, c.email!, email, l.oneClick);
      sent++;
      const now = new Date().toISOString();
      await ctx.supabase.from("marketing_contacts").update({ last_contacted_at: now, updated_at: now }).eq("id", c.id);
    } catch { failed++; }
  }
  return { ok: sent > 0, message: `Sent to ${sent} subscriber${sent === 1 ? "" : "s"}${failed ? `; ${failed} failed (try again later)` : ""}.` };
}

/** One reminder to a customer who ticked "Email me offers" at checkout and didn't finish. Never twice. */
export async function sendCheckoutReminder(ctx: Live, contactId: string): Promise<SendResult> {
  const creds = emailCredentials();
  if (!creds) return { ok: false, message: "Email sending is not set up yet." };
  const { data: c } = await ctx.supabase.from("marketing_contacts").select("id,email,name,cart_summary,checkout_started_at,last_contacted_at,unsubscribed_at").eq("id", contactId).maybeSingle();
  if (!c?.email || !c.checkout_started_at) return { ok: false, message: "Unknown contact." };
  if (c.unsubscribed_at) return { ok: false, message: "They unsubscribed." };
  if (c.last_contacted_at && c.last_contacted_at >= c.checkout_started_at) return { ok: false, message: "A reminder was already sent for this cart." };
  const l = links(c.id, creds.cronSecret);
  const email = buildCheckoutReminderEmail({ storeName: SITE.name, siteUrl: SITE.url, name: c.name, unsubscribeUrl: l.page, mailingAddress: creds.mailingAddress, contactEmail: SITE.email, cart: parseCartSummary(c.cart_summary) });
  try {
    await deliver(nodemailer.createTransport({ service: "gmail", auth: { user: creds.user, pass: creds.appPassword } }), creds.user, c.email, email, l.oneClick);
  } catch { return { ok: false, message: "The email didn't send. Please try again." }; }
  const now = new Date().toISOString();
  await ctx.supabase.from("marketing_contacts").update({ last_contacted_at: now, updated_at: now }).eq("id", c.id);
  return { ok: true, message: "Reminder sent." };
}

/** Records an unsubscribe for the contact a verified link was issued to (store server key). */
export async function unsubscribeContact(contactId: string): Promise<boolean> {
  const db = createSupabaseServiceClient();
  if (!db) return false;
  const { error } = await db.rpc("espr_unsubscribe_marketing", { p_contact_id: contactId });
  return !error;
}

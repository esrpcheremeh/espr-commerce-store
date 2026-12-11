import "server-only";
import nodemailer from "nodemailer";
import { SITE } from "@/config/site";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { emailCredentials } from "@/server/config/email";
import { buildReviewRequestEmail } from "../request-email";
import { unsubscribeToken } from "../unsubscribe-token";

/** Wait this long after delivery before asking, and never ask about orders older than the window. */
export const REVIEW_REQUEST_AFTER = "5 days";
export const REVIEW_REQUEST_WINDOW = "45 days";
/** Per run (daily); Gmail allows about 500 a day from a personal account. */
export const REVIEW_REQUEST_BATCH = 50;

export type ReviewRequestRun =
  | { status: "not-configured" }
  | { status: "done"; due: number; sent: number; skipped: number; failed: number };

type Item = { name: string; slug: string };

/**
 * Daily job (Vercel Cron, /api/cron/review-requests): one review request email per real delivered
 * order, 5 days after delivery, to signed-in customers with a confirmed email who have not
 * unsubscribed, about the products they have not reviewed yet. Each order is claimed in the
 * database before sending, so it is emailed at most once; a failed send is released and retried
 * the next day. Simulated (test mode) orders are never emailed.
 */
export async function runReviewRequests(): Promise<ReviewRequestRun> {
  const creds = emailCredentials();
  const db = createSupabaseServiceClient();
  if (!creds || !db) return { status: "not-configured" };

  const { data: due, error } = await db.rpc("espr_review_requests_due", { p_min_age: REVIEW_REQUEST_AFTER, p_max_age: REVIEW_REQUEST_WINDOW, p_limit: REVIEW_REQUEST_BATCH });
  if (error) throw new Error(`Could not list due review requests: ${error.message}`);

  const transport = nodemailer.createTransport({ service: "gmail", auth: { user: creds.user, pass: creds.appPassword } });
  let sent = 0, skipped = 0, failed = 0;
  for (const row of due ?? []) {
    const items = (Array.isArray(row.items) ? row.items : []) as Item[];
    const { data: claimed } = await db.rpc("espr_claim_review_request", { p_order_id: row.order_id });
    if (!claimed) continue; // already handled by another run
    if (!items.length) { skipped++; continue; } // everything in the order is already reviewed

    const token = encodeURIComponent(unsubscribeToken(row.user_id, creds.cronSecret));
    const unsubscribeUrl = `${SITE.url}/unsubscribe?t=${token}`;
    const oneClickUrl = `${SITE.url}/api/email/unsubscribe?t=${token}`;
    const email = buildReviewRequestEmail({
      storeName: SITE.name, siteUrl: SITE.url, fullName: row.full_name, orderNumber: row.order_number, items,
      unsubscribeUrl, mailingAddress: creds.mailingAddress, contactEmail: SITE.email,
    });
    try {
      await transport.sendMail({
        from: { name: SITE.name, address: creds.user },
        to: row.email,
        subject: email.subject,
        text: email.text,
        html: email.html,
        headers: { "List-Unsubscribe": `<${oneClickUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
      });
      sent++;
    } catch {
      failed++;
      await db.rpc("espr_release_review_request", { p_order_id: row.order_id });
    }
  }
  return { status: "done", due: due?.length ?? 0, sent, skipped, failed };
}

/** Records an unsubscribe for the customer a verified link was issued to. */
export async function optOutOfReviewEmails(userId: string): Promise<boolean> {
  const db = createSupabaseServiceClient();
  if (!db) return false;
  const { error } = await db.rpc("espr_opt_out_review_emails", { p_user_id: userId });
  return !error;
}

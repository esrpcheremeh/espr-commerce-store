import "server-only";
import nodemailer from "nodemailer";
import { SITE } from "@/config/site";
import { LOCALE, TIME_ZONE } from "@/config/locale";
import { US_RETURNS } from "@/config/us-policies";
import type { SupabaseServerClient } from "@/lib/supabase/server";
import { formatAccraDate } from "@/lib/time/format";
import { receiptEmailCredentials } from "@/server/config/email";
import { dbProgress } from "../local-orders";
import { ORDER_SELECT, toOrder, type OrderRow } from "../order-row";
import { receiptSummary } from "../receipt";
import { buildReceiptEmail } from "../receipt-email";
import { orderLinkUrl } from "./order-link";

export type ReceiptEmailStatus = "sent" | "failed" | "unavailable" | "no-email";

const day = (d: Date) => d.toLocaleDateString(LOCALE, { weekday: "short", month: "short", day: "numeric", timeZone: TIME_ZONE });

/**
 * The customer's own order (their session, so RLS decides) with its private link and, when asked,
 * its receipt emailed to the address given at checkout. Null when the order is not theirs.
 */
export async function orderReceipt(userDb: SupabaseServerClient, orderId: string, send: boolean): Promise<{ url: string | null; email?: ReceiptEmailStatus } | null> {
  const { data } = await userDb.from("orders").select(ORDER_SELECT).eq("id", orderId).maybeSingle();
  if (!data) return null;
  const row = data as unknown as OrderRow;
  const url = orderLinkUrl(orderId);
  if (!send) return { url };

  const creds = receiptEmailCredentials();
  if (!creds) return { url, email: "unavailable" };
  const to = (row.delivery_address as { email?: unknown } | null)?.email;
  if (typeof to !== "string" || !to.includes("@")) return { url, email: "no-email" };

  const order = toOrder(row);
  const progress = dbProgress({ ...order, db: order.db! });
  const shipping = ["pending", "confirmed", "processing", "shipped"].includes(progress.status);
  const email = buildReceiptEmail({
    storeName: SITE.name, order, summary: receiptSummary(order, progress.payment),
    arrives: shipping ? `${day(progress.eta[0])} – ${day(progress.eta[1])}` : null,
    orderUrl: url ?? `${SITE.url}/track?order=${orderId}`, placedAt: formatAccraDate(order.createdAt, true),
    contactEmail: SITE.email, returnsDays: US_RETURNS.days,
  });
  try {
    const transport = nodemailer.createTransport({ service: "gmail", auth: { user: creds.user, pass: creds.appPassword } });
    await transport.sendMail({ from: { name: SITE.name, address: creds.user }, replyTo: SITE.email, to, subject: email.subject, text: email.text, html: email.html });
    return { url, email: "sent" };
  } catch {
    return { url, email: "failed" };
  }
}

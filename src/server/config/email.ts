import "server-only";
import { SITE } from "@/config/site";
import { MARKET } from "@/config/market";

/**
 * Review request email configuration (owner 2026-12-11: "Store Gmail for now"). Values live only in
 * Vercel environment variables (production); this module reports what is set and never returns a
 * secret to the page.
 *  - GMAIL_USER: the store Gmail address that sends (defaults to the store's contact email).
 *  - GMAIL_APP_PASSWORD: a Google app password for that account (Sensitive).
 *  - CRON_SECRET: lets only Vercel Cron start the daily job; also signs unsubscribe links (Sensitive).
 *  - SUPABASE_SECRET_KEY: the server-only database key; the job uses it only to call the four
 *    review request routines (Sensitive, production only).
 *  - A mailing address in the market settings: US law (CAN-SPAM) requires one in the footer.
 */
export type EmailCheck = "set" | "missing" | "invalid";
export type EmailStatus = { sender: string; appPassword: EmailCheck; cronSecret: EmailCheck; databaseKey: EmailCheck; mailingAddress: string | null; ready: boolean };

const real = (v: string | undefined) => (v && !v.includes("replace_me") ? v : undefined);

export function emailStatus(env: Record<string, string | undefined> = process.env, address: string | null = MARKET.store.address): EmailStatus {
  const sender = real(env.GMAIL_USER)?.trim() || SITE.email;
  const pw = real(env.GMAIL_APP_PASSWORD)?.replace(/\s+/g, "");
  const appPassword: EmailCheck = !pw ? "missing" : /^[a-z]{16}$/i.test(pw) ? "set" : "invalid";
  const secret = real(env.CRON_SECRET);
  const cronSecret: EmailCheck = !secret ? "missing" : secret.length >= 32 ? "set" : "invalid";
  const key = real(env.SUPABASE_SECRET_KEY);
  const databaseKey: EmailCheck = !key ? "missing" : key.startsWith("sb_secret_") ? "set" : "invalid";
  const ready = appPassword === "set" && cronSecret === "set" && databaseKey === "set" && !!address;
  return { sender, appPassword, cronSecret, databaseKey, mailingAddress: address, ready };
}

/** Sending credentials for the job; null unless everything is configured. Server only. */
export function emailCredentials(env: Record<string, string | undefined> = process.env) {
  const s = emailStatus(env);
  if (!s.ready) return null;
  return { user: s.sender, appPassword: env.GMAIL_APP_PASSWORD!.replace(/\s+/g, ""), cronSecret: env.CRON_SECRET!, mailingAddress: s.mailingAddress! };
}

/**
 * Order receipt emails (transactional, sent when the customer asks at checkout): only the Gmail app
 * password is needed. Null until it is set, so checkout never offers a receipt it cannot send.
 */
export function receiptEmailCredentials(env: Record<string, string | undefined> = process.env) {
  const s = emailStatus(env);
  if (s.appPassword !== "set") return null;
  return { user: s.sender, appPassword: env.GMAIL_APP_PASSWORD!.replace(/\s+/g, "") };
}

/** Secret that signs private order links (receipt QR codes); the same Sensitive CRON_SECRET, with its own purpose. */
export function orderLinkSecret(env: Record<string, string | undefined> = process.env): string | null {
  const secret = real(env.CRON_SECRET);
  return secret && secret.length >= 32 ? secret : null;
}

import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/**
 * Privileged server-only client (SUPABASE_SECRET_KEY; bypasses RLS). Used only by system jobs with
 * no signed-in user, and only to call routines granted to service_role (owner-approved per job;
 * review request emails, 2026-12-11; Stripe card payments, 2026-12-14; reading the one order a signed
 * receipt link names, 2026-12-14). Never use it for reads or writes a visitor's own
 * session can do. Returns null when the key is not configured.
 */
export function createSupabaseServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key || !key.startsWith("sb_secret_")) return null;
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}

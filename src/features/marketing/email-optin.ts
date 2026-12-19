"use client";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { CartItemSummary } from "./reminders";

/** Simple shape check before saving; the database checks the address again. */
export function looksLikeEmail(v: string): boolean {
  return v.trim().length <= 254 && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim());
}

/**
 * Saves (or withdraws) permission to email offers, or a reminder about an unfinished checkout,
 * through public.save_email_consent. Visitors without an account get a guest session first, as at
 * checkout. Without a database connection (local tests) nothing is stored.
 */
export async function saveEmailOptIn(input: { email: string; name?: string; source: "newsletter" | "checkout"; cart?: CartItemSummary[]; subscribe: boolean }): Promise<void> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return;
  const { data } = await sb.auth.getSession();
  if (!data.session) {
    const { error } = await sb.auth.signInAnonymously();
    if (error) throw new Error("session");
  }
  const { error } = await sb.rpc("save_email_consent", {
    p_email: input.email.trim(),
    p_name: input.name?.trim() || "",
    p_source: input.source,
    p_cart: input.source === "checkout" ? (input.cart ?? []).slice(0, 20) : null,
    p_subscribe: input.subscribe,
  });
  if (error) throw new Error(error.message.includes("Too many") ? "limit" : error.message.includes("Invalid email") ? "email" : "save");
}

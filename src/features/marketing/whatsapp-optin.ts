"use client";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { CartItemSummary } from "./reminders";

const DEVICE_KEY = "espr.whatsapp-optin.v1";

/**
 * Saves (or withdraws) a customer's permission for WhatsApp deals or a checkout reminder through
 * public.save_marketing_consent. Visitors without an account get a guest session first, as at
 * checkout. Without a database connection (local tests) the choice is kept on the device.
 */
export async function saveWhatsAppOptIn(input: { phone: string; name?: string; source: "deals" | "checkout"; cart?: CartItemSummary[]; subscribe: boolean }): Promise<void> {
  const sb = getSupabaseBrowserClient();
  if (!sb) {
    try { window.localStorage.setItem(DEVICE_KEY, JSON.stringify({ phone: input.phone, source: input.source, subscribe: input.subscribe })); } catch { /* storage blocked */ }
    return;
  }
  const { data } = await sb.auth.getSession();
  if (!data.session) {
    const { error } = await sb.auth.signInAnonymously();
    if (error) throw new Error("session");
  }
  const { error } = await sb.rpc("save_marketing_consent", {
    p_phone: input.phone,
    p_name: input.name?.trim() || "",
    p_source: input.source,
    p_cart: input.source === "checkout" ? (input.cart ?? []).slice(0, 20) : null,
    p_subscribe: input.subscribe,
  });
  if (error) throw new Error(error.message.includes("Too many") ? "limit" : "save");
}

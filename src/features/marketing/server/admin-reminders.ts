import "server-only";
import type { AdminContext } from "@/server/auth/viewer";
import { parseCartSummary, type ReminderContact } from "../reminders";

export type ReminderFilter = "unfinished" | "all";
export type ReminderChannel = "whatsapp" | "email";

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

/** Labelled sample rows for preview deployments (no live data). */
const SAMPLE: ReminderContact[] = [
  { id: "sample-1", name: "Ama Mensah", phone: "+233240000001", email: null, source: "checkout", consentedAt: hoursAgo(3), checkoutStartedAt: hoursAgo(3), cart: [{ name: "Smart Watch (Fitness & Calls)", quantity: 1 }], lastContactedAt: null, unsubscribedAt: null, unfinished: true },
  { id: "sample-2", name: "Kofi Boateng", phone: "+233200000002", email: null, source: "checkout", consentedAt: hoursAgo(26), checkoutStartedAt: hoursAgo(26), cart: [{ name: "Canvas Backpack", quantity: 2 }, { name: "Matte Lipstick", quantity: 1 }], lastContactedAt: hoursAgo(20), unsubscribedAt: null, unfinished: true },
  { id: "sample-3", name: null, phone: "+233550000003", email: null, source: "deals", consentedAt: hoursAgo(50), checkoutStartedAt: null, cart: [], lastContactedAt: null, unsubscribedAt: null, unfinished: false },
];

const SAMPLE_EMAIL: ReminderContact[] = [
  { id: "sample-e1", name: "Jordan Lee", phone: null, email: "jordan@example.com", source: "checkout", consentedAt: hoursAgo(4), checkoutStartedAt: hoursAgo(4), cart: [{ name: "Smart TV", quantity: 1 }], lastContactedAt: null, unsubscribedAt: null, unfinished: true },
  { id: "sample-e2", name: null, phone: null, email: "sam@example.com", source: "newsletter", consentedAt: hoursAgo(30), checkoutStartedAt: null, cart: [], lastContactedAt: null, unsubscribedAt: null, unfinished: false },
];

/**
 * People who agreed to WhatsApp or email messages (public.marketing_contacts, admin-only RLS). "Did not
 * finish" = checkout opt-in with no order from the same customer since the checkout started,
 * worked out from orders the admin can read. Unsubscribed contacts are never offered for sending.
 */
export async function listReminderContacts(ctx: AdminContext, filter: ReminderFilter, channel: ReminderChannel = "whatsapp"): Promise<{ rows: ReminderContact[]; counts: Record<ReminderFilter, number>; subscribed: number }> {
  let all: ReminderContact[];
  if (ctx.mode === "preview") {
    all = channel === "whatsapp" ? SAMPLE : SAMPLE_EMAIL;
  } else {
    const { data, error } = await ctx.supabase
      .from("marketing_contacts")
      .select("id,user_id,name,phone,email,source,consented_at,checkout_started_at,cart_summary,last_contacted_at,unsubscribed_at")
      .not(channel === "email" ? "email" : "phone", "is", null)
      .order("updated_at", { ascending: false })
      .limit(500);
    if (error) throw new Error("Contacts are temporarily unavailable.");
    const rows = data ?? [];
    const users = [...new Set(rows.filter((r) => r.checkout_started_at && r.user_id).map((r) => r.user_id!))];
    const since = rows.reduce<string | null>((min, r) => (r.checkout_started_at && (!min || r.checkout_started_at < min) ? r.checkout_started_at : min), null);
    const latestOrder = new Map<string, string>();
    if (users.length && since) {
      const orders = await ctx.supabase.from("orders").select("user_id,created_at").in("user_id", users.slice(0, 500)).gte("created_at", since).limit(2000);
      if (orders.error) throw new Error("Contacts are temporarily unavailable.");
      for (const o of orders.data ?? []) {
        if (o.user_id && (latestOrder.get(o.user_id) ?? "") < o.created_at) latestOrder.set(o.user_id, o.created_at);
      }
    }
    all = rows.map((r) => ({
      id: r.id,
      name: r.name,
      phone: r.phone,
      email: r.email,
      source: r.source === "checkout" ? "checkout" : r.source === "newsletter" ? "newsletter" : "deals",
      consentedAt: r.consented_at,
      checkoutStartedAt: r.checkout_started_at,
      cart: parseCartSummary(r.cart_summary),
      lastContactedAt: r.last_contacted_at,
      unsubscribedAt: r.unsubscribed_at,
      unfinished: Boolean(r.checkout_started_at) && !(r.user_id && (latestOrder.get(r.user_id) ?? "") >= r.checkout_started_at!),
    }));
  }
  const active = all.filter((r) => !r.unsubscribedAt);
  const unfinished = active.filter((r) => r.unfinished);
  return { rows: filter === "unfinished" ? unfinished : all, counts: { unfinished: unfinished.length, all: all.length }, subscribed: active.length };
}

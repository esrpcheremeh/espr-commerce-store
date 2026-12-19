import { SITE } from "@/config/site";

/** What a customer had in their cart when they agreed to a reminder (names and quantities only). */
export type CartItemSummary = { name: string; quantity: number };

export type ReminderContact = {
  id: string;
  name: string | null;
  phone: string | null; // +1..., +233...
  email: string | null;
  source: "deals" | "checkout" | "newsletter";
  consentedAt: string;
  checkoutStartedAt: string | null;
  cart: CartItemSummary[];
  lastContactedAt: string | null;
  unsubscribedAt: string | null;
  /** Checkout opt-in with no order placed since. */
  unfinished: boolean;
};

const firstName = (name: string | null) => name?.trim().split(/\s+/)[0] || "there";

function listItems(cart: CartItemSummary[]): string {
  const names = cart.map((c) => (c.quantity > 1 ? `${c.quantity} × ${c.name}` : c.name));
  if (names.length <= 2) return names.join(" and ");
  return `${names.slice(0, 2).join(", ")} and ${names.length - 2} more`;
}

/** Friendly WhatsApp text for a contact: a checkout reminder, or a welcome with today's deals. */
export function reminderMessage(c: Pick<ReminderContact, "name" | "cart" | "unfinished">): string {
  const hi = `Hello ${firstName(c.name)}, this is ${SITE.name}.`;
  const stop = "If you'd rather not get messages from us, just reply STOP.";
  if (c.unfinished && c.cart.length) {
    return `${hi} We noticed you didn't finish your order for ${listItems(c.cart)}. Can we help with anything? You can finish here: ${SITE.url}/cart\n\n${stop}`;
  }
  return `${hi} Thank you for joining our WhatsApp deals! Here are today's offers: ${SITE.url}/deals\n\n${stop}`;
}

/** Opens WhatsApp on the store's phone with the message ready to send to this customer. */
export function whatsappSendUrl(phone: string, text: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

/** Parse the stored cart summary (untrusted JSON). */
export function parseCartSummary(raw: unknown): CartItemSummary[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((x) => {
    if (typeof x !== "object" || x === null) return [];
    const o = x as Record<string, unknown>;
    return typeof o.name === "string" && o.name ? [{ name: o.name.slice(0, 120), quantity: typeof o.quantity === "number" && o.quantity > 0 ? Math.min(99, Math.floor(o.quantity)) : 1 }] : [];
  }).slice(0, 20);
}

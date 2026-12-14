import "server-only";
import { SITE } from "@/config/site";
import { signedKey, verifySignedKey } from "@/lib/signed-id";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { orderLinkSecret } from "@/server/config/email";
import type { LocalOrder } from "../local-orders";
import { ORDER_SELECT, toOrder, type OrderRow } from "../order-row";
import { receiptPath } from "../receipt-link";

/**
 * Receipt magic links (HUG_CHOICE_DESIGN_CONSTITUTION.md section 14):
 * `/receipt/<order number>/<customer-name>?k=<key>`. The order number and name make the link
 * readable; the key (HMAC of the order number with a server secret) is what opens it, so a link
 * cannot be guessed or edited. It shows that one order's receipt and status, read only, with no
 * street address or phone number. Needs CRON_SECRET (signing) and SUPABASE_SECRET_KEY (reading the
 * order without a customer session); until both are set no link is offered.
 */
const PURPOSE = "receipt-link";

export function orderLinksReady(): boolean {
  return !!orderLinkSecret() && !!createSupabaseServiceClient();
}

/** Absolute receipt link for an order, or null when links are not set up. */
export function orderLinkUrl(order: { number: string; name: string }, base = SITE.url): string | null {
  const secret = orderLinkSecret();
  if (!secret || !orderLinksReady()) return null;
  return `${base.replace(/\/$/, "")}${receiptPath(order.number, order.name)}?k=${signedKey(PURPOSE, order.number, secret)}`;
}

/** The order a link was issued for, or null (wrong or edited key, links not set up, or no such order). */
export async function orderFromLink(number: string, key: string | null | undefined): Promise<LocalOrder | null> {
  const n = /^ES(\d{1,12})$/.exec(number)?.[1];
  const db = createSupabaseServiceClient();
  if (!n || !db || !verifySignedKey(PURPOSE, number, key, orderLinkSecret() ?? undefined)) return null;
  const { data, error } = await db.from("orders").select(ORDER_SELECT).eq("order_number", Number(n)).maybeSingle();
  if (error || !data) return null;
  const order = toOrder(data as unknown as OrderRow);
  return order.number === number ? order : null;
}

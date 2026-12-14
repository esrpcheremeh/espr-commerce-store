import "server-only";
import { SITE } from "@/config/site";
import { signedIdToken, verifySignedIdToken } from "@/lib/signed-id";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { orderLinkSecret } from "@/server/config/email";
import type { LocalOrder } from "../local-orders";
import { ORDER_SELECT, toOrder, type OrderRow } from "../order-row";

/**
 * Private order links for receipt QR codes and receipt emails (HUG_CHOICE_DESIGN_CONSTITUTION.md
 * section 14): `/order/<order id>.<signature>`. The link opens that one order's status and receipt,
 * read only, with no street address or phone number. Needs CRON_SECRET (signing) and
 * SUPABASE_SECRET_KEY (reading the order without a customer session); until both are set no link
 * is offered.
 */
const PURPOSE = "order-link";

export function orderLinksReady(): boolean {
  return !!orderLinkSecret() && !!createSupabaseServiceClient();
}

/** Absolute private link for an order, or null when links are not set up. */
export function orderLinkUrl(orderId: string, base = SITE.url): string | null {
  const secret = orderLinkSecret();
  if (!secret || !orderLinksReady()) return null;
  return `${base.replace(/\/$/, "")}/order/${signedIdToken(PURPOSE, orderId, secret)}`;
}

/** The order a link was issued for, or null (bad or forged token, links not set up, or no such order). */
export async function orderFromLink(token: string): Promise<LocalOrder | null> {
  const id = verifySignedIdToken(PURPOSE, token, orderLinkSecret() ?? undefined);
  const db = createSupabaseServiceClient();
  if (!id || !db) return null;
  const { data, error } = await db.from("orders").select(ORDER_SELECT).eq("id", id).maybeSingle();
  if (error || !data) return null;
  return toOrder(data as unknown as OrderRow);
}

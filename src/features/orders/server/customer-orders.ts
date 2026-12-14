import "server-only";
import type { SupabaseServerClient } from "@/lib/supabase/server";
import type { LocalOrder } from "../local-orders";
import { ORDER_SELECT, toOrder, type OrderRow } from "../order-row";

/**
 * Customer order reads (the history view and the orders table); RLS (orders_read_own,
 * order_items_read_own, order_events_read_own) restricts every row to the signed-in customer.
 */
export async function listMyOrders(supabase: SupabaseServerClient) {
  const { data, error } = await supabase
    .from("v_customer_history")
    .select("order_id,order_number,status,total_pesewas,currency,created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error("Your orders are temporarily unavailable.");
  return data ?? [];
}

/** One of the customer's own orders in its customer-facing shape (the same as the order page and receipt). */
export async function getMyOrder(supabase: SupabaseServerClient, orderId: string): Promise<LocalOrder | null> {
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return null;
  const { data, error } = await supabase.from("orders").select(ORDER_SELECT).eq("id", orderId).maybeSingle();
  if (error) throw new Error("This order is temporarily unavailable.");
  return data ? toOrder(data as unknown as OrderRow) : null;
}

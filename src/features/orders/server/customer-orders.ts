import "server-only";
import type { SupabaseServerClient } from "@/lib/supabase/server";

/**
 * Customer order reads through security_invoker views; RLS (orders_read_own, order_items_read_own,
 * order_events_read_own) restricts every row to the signed-in customer.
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

export async function getMyOrder(supabase: SupabaseServerClient, orderId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return null;
  const [receipt, tracking] = await Promise.all([
    supabase.from("v_order_receipt").select("*").eq("order_id", orderId),
    supabase.from("v_order_tracking").select("*").eq("order_id", orderId).order("event_time", { ascending: true }),
  ]);
  if (receipt.error || tracking.error) throw new Error("This order is temporarily unavailable.");
  const lines = receipt.data ?? [];
  const head = lines[0];
  if (!head) return null;
  return {
    head,
    lines,
    tracking: tracking.data ?? [],
  };
}

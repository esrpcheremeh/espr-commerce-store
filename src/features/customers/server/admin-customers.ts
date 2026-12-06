import "server-only";
import type { AdminContext } from "@/server/auth/viewer";
import { FIXTURE_ORDERS } from "@/features/orders/fixtures";

export type CustomerRow = { id: string; name: string; phone: string | null; joined: string; deliveredOrders: number; deliveredValuePesewas: string; lastOrderAt: string | null };

/**
 * Customers = profiles readable by admins (espr_admin_read), with delivered-order aggregates from
 * v_customer_insights. Email addresses live in Supabase Auth and are not exposed to the app.
 */
export async function listCustomers(ctx: AdminContext, opts: { q?: string; page?: number }) {
  const pageSize = 25;
  const page = Math.max(1, opts.page ?? 1);
  if (ctx.mode === "preview") {
    const names = [...new Set(FIXTURE_ORDERS.map((o) => o.customer))];
    const rows: CustomerRow[] = names.map((name, i) => {
      const delivered = FIXTURE_ORDERS.filter((o) => o.customer === name && o.status === "delivered");
      return { id: `sample-${i}`, name, phone: "+233 20 000 0000", joined: "2026-11-01T09:00:00Z", deliveredOrders: delivered.length, deliveredValuePesewas: String(delivered.reduce((s, o) => s + Number(o.totalPesewas), 0)), lastOrderAt: delivered[0]?.createdAt ?? null };
    }).filter((r) => !opts.q || r.name.toLowerCase().includes(opts.q.toLowerCase()));
    return { rows, total: rows.length, page: 1, pageCount: 1 };
  }
  let query = ctx.supabase.from("profiles").select("id,full_name,phone,created_at", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1);
  if (opts.q) query = query.ilike("full_name", `%${opts.q.replace(/[%_\\]/g, "")}%`);
  const { data, count, error } = await query;
  if (error) throw new Error("Customers are temporarily unavailable.");
  const ids = (data ?? []).map((p) => p.id);
  const insights = ids.length ? await ctx.supabase.from("v_customer_insights").select("*").in("user_id", ids) : { data: [] };
  const byUser = new Map((insights.data ?? []).map((r) => [r.user_id, r]));
  const rows: CustomerRow[] = (data ?? []).map((p) => {
    const ins = byUser.get(p.id);
    return { id: p.id, name: p.full_name || "No name given", phone: p.phone, joined: p.created_at, deliveredOrders: Number(ins?.delivered_orders ?? 0), deliveredValuePesewas: String(ins?.delivered_order_value_pesewas ?? 0), lastOrderAt: ins?.latest_order_at ?? null };
  });
  return { rows, total: count ?? rows.length, page, pageCount: Math.max(1, Math.ceil((count ?? 0) / pageSize)) };
}

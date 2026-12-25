import "server-only";
import type { AdminContext } from "@/server/auth/viewer";
import { FIXTURE_DELIVERY_FEE_PESEWAS, FIXTURE_ORDERS } from "../fixtures";
import { ORDER_STATUSES, type OrderStatus } from "../status";

export type AdminOrderRow = { id: string; orderNumber: number; customer: string; place: string; status: OrderStatus; totalPesewas: string; createdAt: string };
const PAGE_SIZE = 20;

function recipient(addr: unknown): string {
  const a = (addr ?? {}) as Record<string, unknown>;
  return typeof a.recipient_name === "string" ? a.recipient_name : "";
}

function placeOf(addr: unknown): string {
  const a = (addr ?? {}) as Record<string, string>;
  return [a.city, a.region].filter(Boolean).join(", ");
}

export async function listAdminOrders(ctx: AdminContext, opts: { status?: string; page?: number }) {
  const status = (ORDER_STATUSES as readonly string[]).includes(opts.status ?? "") ? (opts.status as OrderStatus) : undefined;
  const page = Math.max(1, opts.page ?? 1);
  if (ctx.mode === "preview") {
    const all = FIXTURE_ORDERS.filter((o) => !status || o.status === status);
    const rows: AdminOrderRow[] = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((o) => ({ id: o.id, orderNumber: o.orderNumber, customer: o.customer, place: `${o.city}, ${o.region}`, status: o.status, totalPesewas: o.totalPesewas, createdAt: o.createdAt }));
    return { rows, total: all.length, page, pageCount: Math.max(1, Math.ceil(all.length / PAGE_SIZE)) };
  }
  await ctx.supabase.rpc("progress_my_orders"); // advances test orders (payments are simulated)
  let q = ctx.supabase.from("orders").select("id,order_number,user_id,status,total_pesewas,delivery_address,created_at", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (status) q = q.eq("status", status);
  const { data, count, error } = await q;
  if (error) throw new Error("Orders are temporarily unavailable.");
  const names = await profileNames(ctx, (data ?? []).map((o) => o.user_id));
  const rows: AdminOrderRow[] = (data ?? []).map((o) => ({ id: o.id, orderNumber: o.order_number, customer: names.get(o.user_id) || recipient(o.delivery_address) || "Customer", place: placeOf(o.delivery_address), status: o.status as OrderStatus, totalPesewas: String(o.total_pesewas), createdAt: o.created_at }));
  return { rows, total: count ?? rows.length, page, pageCount: Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE)) };
}

async function profileNames(ctx: Extract<AdminContext, { mode: "live" }>, ids: string[]) {
  const unique = [...new Set(ids)].slice(0, 100);
  if (!unique.length) return new Map<string, string>();
  const { data } = await ctx.supabase.from("profiles").select("id,full_name").in("id", unique);
  return new Map((data ?? []).map((p) => [p.id, p.full_name]));
}

export type AdminOrderDetail = {
  id: string; orderNumber: number; customer: string; status: OrderStatus; createdAt: string; address: Record<string, string>;
  subtotalPesewas: string; deliveryPesewas: string; taxPesewas: string; discountPesewas: string; totalPesewas: string; trackingNumber: string | null; carrier: string | null;
  items: { name: string; variant: string; sku: string; qty: number; unitPesewas: string; linePesewas: string }[];
  events: { status: string; description: string | null; at: string; customerVisible: boolean }[];
  payments: { provider: string; method: string; type: string; status: string; amountPesewas: string; at: string }[];
};

export async function getAdminOrder(ctx: AdminContext, id: string): Promise<AdminOrderDetail | null> {
  if (ctx.mode === "preview") {
    const o = FIXTURE_ORDERS.find((f) => f.id === id);
    if (!o) return null;
    const items = o.items.map((it) => ({ name: it.name, variant: it.variant, sku: it.sku, qty: it.qty, unitPesewas: it.unitPesewas, linePesewas: String(Number(it.unitPesewas) * it.qty) }));
    const subtotal = items.reduce((s, it) => s + Number(it.linePesewas), 0);
    return {
      id: o.id, orderNumber: o.orderNumber, customer: o.customer, status: o.status, createdAt: o.createdAt,
      address: { recipient_name: o.customer, city: o.city, region: o.region, address_line: "Address on file" },
      subtotalPesewas: String(subtotal), deliveryPesewas: FIXTURE_DELIVERY_FEE_PESEWAS, taxPesewas: "0", discountPesewas: "0", totalPesewas: o.totalPesewas, trackingNumber: null, carrier: null,
      items, events: [{ status: o.status, description: "Order update", at: o.createdAt, customerVisible: true }], payments: [],
    };
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  await ctx.supabase.rpc("progress_my_orders");
  const [order, items, events, payments] = await Promise.all([
    ctx.supabase.from("orders").select("*").eq("id", id).maybeSingle(),
    ctx.supabase.from("order_items").select("product_name,variant_name,sku,quantity,unit_price_pesewas,line_total_pesewas").eq("order_id", id),
    ctx.supabase.from("order_events").select("status,description,customer_visible,created_at").eq("order_id", id).order("created_at"),
    ctx.supabase.from("payment_transactions").select("provider,payment_method,transaction_type,status,amount_pesewas,created_at").eq("order_id", id).order("created_at"),
  ]);
  if (order.error || items.error || events.error || payments.error) throw new Error("This order is temporarily unavailable.");
  const o = order.data;
  if (!o) return null;
  const names = await profileNames(ctx, [o.user_id]);
  return {
    id: o.id, orderNumber: o.order_number, customer: names.get(o.user_id) || recipient(o.delivery_address) || "Customer", status: o.status as OrderStatus, createdAt: o.created_at,
    address: (o.delivery_address ?? {}) as Record<string, string>,
    subtotalPesewas: String(o.subtotal_pesewas), deliveryPesewas: String(o.delivery_fee_pesewas), taxPesewas: String(o.tax_pesewas ?? 0), discountPesewas: String(o.discount_pesewas), totalPesewas: String(o.total_pesewas), trackingNumber: o.tracking_number, carrier: o.carrier,
    items: (items.data ?? []).map((i) => ({ name: i.product_name, variant: i.variant_name, sku: i.sku, qty: i.quantity, unitPesewas: String(i.unit_price_pesewas), linePesewas: String(i.line_total_pesewas) })),
    events: (events.data ?? []).map((e) => ({ status: e.status, description: e.description, at: e.created_at, customerVisible: e.customer_visible })),
    payments: (payments.data ?? []).map((p) => ({ provider: p.provider, method: p.payment_method, type: p.transaction_type, status: p.status, amountPesewas: String(p.amount_pesewas), at: p.created_at })),
  };
}

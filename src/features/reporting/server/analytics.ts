import "server-only";
import type { AdminContext } from "@/server/auth/viewer";
import { TIME_ZONE } from "@/config/locale";
import { safeImageUrl } from "@/features/catalog/query";
import { FIXTURE_PRODUCTS } from "@/features/catalog/fixtures";
import { FIXTURE_ORDERS } from "@/features/orders/fixtures";
import { todayIn } from "../periods";
import { getProductSales } from "./dashboard";

/**
 * Analytics figures for a period of US business days, from the read-only functions in
 * 20261223130000_admin_analytics and admin-readable tables. Nothing here is estimated.
 */
const inPeriod = (ts: string | null | undefined, from: string, to: string) => {
  if (!ts) return false;
  const d = todayIn(TIME_ZONE, new Date(ts));
  return d >= from && d <= to;
};

export type StateSale = { state: string; orders: number; valuePesewas: number };

export async function getSalesByState(ctx: AdminContext, from: string, to: string): Promise<StateSale[]> {
  if (ctx.mode === "preview") {
    const map = new Map<string, StateSale>();
    for (const o of FIXTURE_ORDERS.filter((x) => x.status !== "cancelled" && x.status !== "pending")) {
      const s = map.get(o.region) ?? { state: o.region, orders: 0, valuePesewas: 0 };
      map.set(o.region, { ...s, orders: s.orders + 1, valuePesewas: s.valuePesewas + Number(o.totalPesewas) });
    }
    return [...map.values()].sort((a, b) => b.valuePesewas - a.valuePesewas);
  }
  const { data, error } = await ctx.supabase.rpc("admin_sales_by_state", { p_from: from, p_to: to });
  if (error) throw new Error("Sales by state are temporarily unavailable.");
  return (data ?? []).map((r) => ({ state: r.state ?? "Unknown", orders: Number(r.paid_orders), valuePesewas: Number(r.order_value_pesewas) }));
}

export type Fulfilment = { paid: number; confirmed: number; processing: number; shipped: number; delivered: number; cancelled: number; hoursToShip: number | null; hoursToDeliver: number | null };

export async function getFulfilment(ctx: AdminContext, from: string, to: string): Promise<Fulfilment> {
  if (ctx.mode === "preview") {
    const c = (s: string) => FIXTURE_ORDERS.filter((o) => o.status === s).length;
    return { paid: FIXTURE_ORDERS.length - c("pending"), confirmed: c("confirmed"), processing: c("processing"), shipped: c("shipped"), delivered: c("delivered"), cancelled: c("cancelled"), hoursToShip: 26.5, hoursToDeliver: 70 };
  }
  const { data, error } = await ctx.supabase.rpc("admin_fulfilment_stats", { p_from: from, p_to: to });
  if (error) throw new Error("Fulfilment figures are temporarily unavailable.");
  const r = data?.[0];
  return {
    paid: Number(r?.paid_orders ?? 0), confirmed: Number(r?.confirmed ?? 0), processing: Number(r?.processing ?? 0), shipped: Number(r?.shipped ?? 0),
    delivered: Number(r?.delivered ?? 0), cancelled: Number(r?.cancelled ?? 0),
    hoursToShip: r?.avg_hours_to_ship == null ? null : Number(r.avg_hours_to_ship), hoursToDeliver: r?.avg_hours_to_deliver == null ? null : Number(r.avg_hours_to_deliver),
  };
}

export type TopCustomer = { userId: string; name: string; orders: number; valuePesewas: number; isNew: boolean };

export async function getTopCustomers(ctx: AdminContext, from: string, to: string, limit = 8): Promise<TopCustomer[]> {
  if (ctx.mode === "preview") {
    const map = new Map<string, TopCustomer>();
    for (const o of FIXTURE_ORDERS.filter((x) => x.status !== "pending")) {
      const t = map.get(o.customer) ?? { userId: o.customer, name: o.customer, orders: 0, valuePesewas: 0, isNew: o.customer === "Customer A" };
      map.set(o.customer, { ...t, orders: t.orders + 1, valuePesewas: t.valuePesewas + (o.status === "cancelled" ? 0 : Number(o.totalPesewas)) });
    }
    return [...map.values()].sort((a, b) => b.valuePesewas - a.valuePesewas).slice(0, limit);
  }
  const { data, error } = await ctx.supabase.rpc("admin_customer_sales", { p_from: from, p_to: to, p_limit: limit });
  if (error) throw new Error("Customer figures are temporarily unavailable.");
  const ids = (data ?? []).map((r) => r.user_id);
  const names = new Map<string, string>();
  if (ids.length) {
    const { data: profiles } = await ctx.supabase.from("profiles").select("id,full_name").in("id", ids);
    for (const p of profiles ?? []) if (p.full_name) names.set(p.id, p.full_name);
  }
  return (data ?? []).map((r) => ({ userId: r.user_id, name: names.get(r.user_id) ?? "Customer", orders: Number(r.paid_orders), valuePesewas: Number(r.order_value_pesewas ?? 0), isNew: r.is_new }));
}

export type SlowMover = { productId: string; name: string; stock: number; stockValuePesewas: number; imageUrl: string | null };

/** Products on sale with stock but no units sold in the period, most stock first. */
export async function getSlowMovers(ctx: AdminContext, from: string, to: string, limit = 8): Promise<SlowMover[]> {
  const sold = new Set((await getProductSales(ctx, from, to, 500)).map((s) => s.productId).filter(Boolean));
  if (ctx.mode === "preview") {
    return FIXTURE_PRODUCTS.filter((p) => !sold.has(p.id)).slice(0, limit).map((p, i) => ({ productId: p.id, name: p.name, stock: 10 + i * 3, stockValuePesewas: (10 + i * 3) * Number(p.variants[0]?.pricePesewas ?? 0), imageUrl: p.imageUrl }));
  }
  const { data, error } = await ctx.supabase.from("product_variants").select("product_id,stock_quantity,price_pesewas,is_active,products!inner(id,name,status)").eq("is_active", true).eq("products.status", "active").gt("stock_quantity", 0).limit(1000);
  if (error) throw new Error("Slow movers are temporarily unavailable.");
  const byProduct = new Map<string, SlowMover>();
  for (const v of data ?? []) {
    if (sold.has(v.product_id)) continue;
    const p = v.products as unknown as { id: string; name: string };
    const m = byProduct.get(v.product_id) ?? { productId: v.product_id, name: p.name, stock: 0, stockValuePesewas: 0, imageUrl: null };
    byProduct.set(v.product_id, { ...m, stock: m.stock + v.stock_quantity, stockValuePesewas: m.stockValuePesewas + v.stock_quantity * Number(v.price_pesewas) });
  }
  const rows = [...byProduct.values()].sort((a, b) => b.stockValuePesewas - a.stockValuePesewas).slice(0, limit);
  if (rows.length) {
    const { data: imgs } = await ctx.supabase.from("product_images").select("product_id,storage_path").in("product_id", rows.map((r) => r.productId)).order("is_primary", { ascending: false }).order("sort_order");
    const photos = new Map<string, string>();
    for (const i of imgs ?? []) { const src = safeImageUrl(i.storage_path); if (src && !photos.has(i.product_id)) photos.set(i.product_id, src); }
    for (const r of rows) r.imageUrl = photos.get(r.productId) ?? null;
  }
  return rows;
}

export type MarketingStats = { signUps: number; unsubscribes: number; checkoutsStarted: number; abandoned: number; remindersSent: number; subscribers: number };

/** Email/WhatsApp sign-ups and checkout follow-up for the period (marketing_contacts; an abandoned checkout has no later order). */
export async function getMarketingStats(ctx: AdminContext, from: string, to: string): Promise<MarketingStats> {
  if (ctx.mode === "preview") return { signUps: 3, unsubscribes: 0, checkoutsStarted: 2, abandoned: 2, remindersSent: 1, subscribers: 5 };
  const { data, error } = await ctx.supabase.from("marketing_contacts").select("user_id,consented_at,checkout_started_at,last_contacted_at,unsubscribed_at").limit(5000);
  if (error) throw new Error("Marketing figures are temporarily unavailable.");
  const rows = data ?? [];
  const users = [...new Set(rows.filter((r) => r.checkout_started_at && r.user_id).map((r) => r.user_id!))];
  const latestOrder = new Map<string, string>();
  if (users.length) {
    const { data: orders } = await ctx.supabase.from("orders").select("user_id,created_at").in("user_id", users).order("created_at", { ascending: false }).limit(5000);
    for (const o of orders ?? []) if (!latestOrder.has(o.user_id)) latestOrder.set(o.user_id, o.created_at);
  }
  const started = rows.filter((r) => inPeriod(r.checkout_started_at, from, to));
  return {
    signUps: rows.filter((r) => inPeriod(r.consented_at, from, to)).length,
    unsubscribes: rows.filter((r) => inPeriod(r.unsubscribed_at, from, to)).length,
    checkoutsStarted: started.length,
    abandoned: started.filter((r) => !(r.user_id && (latestOrder.get(r.user_id) ?? "") >= r.checkout_started_at!)).length,
    remindersSent: rows.filter((r) => inPeriod(r.last_contacted_at, from, to)).length,
    subscribers: rows.filter((r) => !r.unsubscribed_at).length,
  };
}

export type Profit = { merchandisePesewas: number; costedMerchandisePesewas: number; costPesewas: number; grossProfitPesewas: number; lines: number; costedLines: number };

/** Gross profit on order lines that have a recorded cost (admin-only cost records; nothing estimated). */
export async function getProfit(ctx: AdminContext, from: string, to: string): Promise<Profit> {
  const empty = { merchandisePesewas: 0, costedMerchandisePesewas: 0, costPesewas: 0, grossProfitPesewas: 0, lines: 0, costedLines: 0 };
  if (ctx.mode === "preview") return empty;
  const { data, error } = await ctx.supabase.rpc("admin_profit_period", { p_from: from, p_to: to });
  if (error) throw new Error("Profit figures are temporarily unavailable.");
  const r = data?.[0];
  if (!r) return empty;
  return {
    merchandisePesewas: Number(r.merchandise_pesewas), costedMerchandisePesewas: Number(r.costed_merchandise_pesewas), costPesewas: Number(r.cost_pesewas),
    grossProfitPesewas: Number(r.gross_profit_pesewas), lines: Number(r.lines), costedLines: Number(r.costed_lines),
  };
}

export type ProductProfit = { productId: string | null; name: string; units: number; merchandisePesewas: number; costPesewas: number; profitPesewas: number };

export async function getProductProfit(ctx: AdminContext, from: string, to: string, limit = 8): Promise<ProductProfit[]> {
  if (ctx.mode === "preview") return [];
  const { data, error } = await ctx.supabase.rpc("admin_product_profit", { p_from: from, p_to: to, p_limit: limit });
  if (error) throw new Error("Profit by product is temporarily unavailable.");
  return (data ?? []).map((r) => ({ productId: r.product_id, name: r.product_name, units: Number(r.units_sold), merchandisePesewas: Number(r.merchandise_pesewas), costPesewas: Number(r.cost_pesewas), profitPesewas: Number(r.gross_profit_pesewas) }));
}

import "server-only";
import type { AdminContext } from "@/server/auth/viewer";
import { FIXTURE_ORDERS } from "@/features/orders/fixtures";
import { FIXTURE_CATEGORIES, FIXTURE_PRODUCTS } from "@/features/catalog/fixtures";
import { fixtureDailySales, type DailySales } from "../fixtures";
import { getInventory } from "@/features/inventory/server/inventory";
import { TIME_ZONE } from "@/config/locale";
import { datesBetween, todayIn } from "../periods";

/**
 * Admin reporting through the existing security_invoker reference views. Each view also checks
 * private.espr_is_admin(), so non-admins get no rows even if they reach these queries.
 * "Net collections" = settled payments minus refunds (cash basis), as defined by v_daily_sales.
 */
export type Overview = {
  activeProducts: number; totalOrders: number; pendingOrders: number; deliveredOrders: number;
  purchasingCustomers: number; lowStockVariants: number; netCollectionsPesewas: string;
};

export async function getOverview(ctx: AdminContext): Promise<Overview> {
  if (ctx.mode === "preview") {
    return {
      activeProducts: FIXTURE_PRODUCTS.length,
      totalOrders: FIXTURE_ORDERS.length,
      pendingOrders: FIXTURE_ORDERS.filter((o) => o.status === "pending").length,
      deliveredOrders: FIXTURE_ORDERS.filter((o) => o.status === "delivered").length,
      purchasingCustomers: new Set(FIXTURE_ORDERS.map((o) => o.customer)).size,
      lowStockVariants: (await getInventory(ctx, { lowOnly: true })).length,
      netCollectionsPesewas: fixtureDailySales(30).reduce((s, d) => s + BigInt(d.netPesewas), 0n).toString(),
    };
  }
  const { data, error } = await ctx.supabase.from("v_business_overview").select("*").maybeSingle();
  if (error) throw new Error("The overview is temporarily unavailable.");
  return {
    activeProducts: Number(data?.active_products ?? 0),
    totalOrders: Number(data?.total_orders ?? 0),
    pendingOrders: Number(data?.pending_orders ?? 0),
    deliveredOrders: Number(data?.delivered_orders ?? 0),
    purchasingCustomers: Number(data?.purchasing_customers ?? 0),
    lowStockVariants: Number(data?.low_stock_variants ?? 0),
    netCollectionsPesewas: String(data?.net_collections_pesewas ?? 0),
  };
}

/** Daily sales for the last `days` US business days, ending today (days without sales are zero). */
export async function getDailySales(ctx: AdminContext, days: number): Promise<DailySales[]> {
  const to = todayIn(TIME_ZONE);
  return getDailySalesBetween(ctx, addDaysIso(to, -(days - 1)), to);
}

/** Daily sales from `from` to `to` (US business days, inclusive), one row per day. Source: v_daily_sales. */
export async function getDailySalesBetween(ctx: AdminContext, from: string, to: string): Promise<DailySales[]> {
  const dates = datesBetween(from, to);
  if (ctx.mode === "preview") return fixtureDailySales(dates.length, to);
  const { data, error } = await ctx.supabase.from("v_daily_sales").select("*").gte("sales_date", from).lte("sales_date", to).order("sales_date");
  if (error) throw new Error("Sales are temporarily unavailable.");
  const byDate = new Map((data ?? []).map((r) => [r.sales_date, r]));
  return dates.map((date) => {
    const r = byDate.get(date);
    return { date, orders: Number(r?.paid_order_count ?? 0), grossPesewas: String(r?.gross_collections_pesewas ?? 0), refundsPesewas: String(r?.refunds_pesewas ?? 0), netPesewas: String(r?.net_collections_pesewas ?? 0) };
  });
}

function addDaysIso(iso: string, days: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
}

export type RankedRow = { id: string; name: string; units: number; valuePesewas: string };

export async function getTopProducts(ctx: AdminContext, limit = 5): Promise<RankedRow[]> {
  if (ctx.mode === "preview") {
    const totals = new Map<string, { units: number; value: number }>();
    for (const o of FIXTURE_ORDERS.filter((f) => f.status === "delivered")) for (const it of o.items) {
      const t = totals.get(it.name) ?? { units: 0, value: 0 };
      totals.set(it.name, { units: t.units + it.qty, value: t.value + it.qty * Number(it.unitPesewas) });
    }
    return [...totals.entries()].sort((a, b) => b[1].units - a[1].units).slice(0, limit).map(([name, t]) => ({ id: name, name, units: t.units, valuePesewas: String(t.value) }));
  }
  const { data, error } = await ctx.supabase.from("v_top_selling_products").select("*").order("units_sold", { ascending: false }).limit(limit);
  if (error) throw new Error("Top products are temporarily unavailable.");
  return (data ?? []).map((r) => ({ id: r.product_id ?? "", name: r.product_name ?? "", units: Number(r.units_sold ?? 0), valuePesewas: String(r.delivered_merchandise_value_pesewas ?? 0) }));
}

export async function getSalesByCategory(ctx: AdminContext): Promise<RankedRow[]> {
  if (ctx.mode === "preview") {
    const top = await getTopProducts(ctx, 50);
    const map = new Map<string, { units: number; value: bigint }>();
    for (const t of top) {
      const cat = FIXTURE_PRODUCTS.find((p) => p.name === t.name)?.categorySlug;
      const name = FIXTURE_CATEGORIES.find((c) => c.slug === cat)?.name ?? "Other";
      const m = map.get(name) ?? { units: 0, value: 0n };
      map.set(name, { units: m.units + t.units, value: m.value + BigInt(t.valuePesewas) });
    }
    return [...map.entries()].map(([name, m]) => ({ id: name, name, units: m.units, valuePesewas: m.value.toString() })).sort((a, b) => b.units - a.units);
  }
  const { data, error } = await ctx.supabase.from("v_sales_by_category").select("*").order("units_sold", { ascending: false });
  if (error) throw new Error("Category sales are temporarily unavailable.");
  return (data ?? []).map((r) => ({ id: r.category_id ?? "", name: r.category_name ?? "", units: Number(r.units_sold ?? 0), valuePesewas: String(r.delivered_merchandise_value_pesewas ?? 0) }));
}

export async function getMonthlySales(ctx: AdminContext) {
  if (ctx.mode === "preview") {
    const days = fixtureDailySales(60);
    const map = new Map<string, { gross: bigint; refunds: bigint; net: bigint }>();
    for (const d of days) {
      const m = d.date.slice(0, 7);
      const t = map.get(m) ?? { gross: 0n, refunds: 0n, net: 0n };
      map.set(m, { gross: t.gross + BigInt(d.grossPesewas), refunds: t.refunds + BigInt(d.refundsPesewas), net: t.net + BigInt(d.netPesewas) });
    }
    return [...map.entries()].map(([month, t]) => ({ month, grossPesewas: t.gross.toString(), refundsPesewas: t.refunds.toString(), netPesewas: t.net.toString() })).reverse();
  }
  const { data, error } = await ctx.supabase.from("v_monthly_sales").select("*").order("sales_month", { ascending: false }).limit(12);
  if (error) throw new Error("Monthly sales are temporarily unavailable.");
  return (data ?? []).map((r) => ({ month: (r.sales_month ?? "").slice(0, 7), grossPesewas: String(r.gross_collections_pesewas ?? 0), refundsPesewas: String(r.refunds_pesewas ?? 0), netPesewas: String(r.net_collections_pesewas ?? 0) }));
}

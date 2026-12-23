import "server-only";
import type { AdminContext } from "@/server/auth/viewer";
import { safeImageUrl } from "@/features/catalog/query";
import { FIXTURE_PRODUCTS } from "@/features/catalog/fixtures";
import { FIXTURE_ORDERS } from "@/features/orders/fixtures";
import { fixtureDailySales } from "../fixtures";
import { getInventory } from "@/features/inventory/server/inventory";
import { getSalesByCategory, getTopProducts } from "./reporting";

/**
 * Period figures for the dashboard, from the read-only database functions added in
 * 20261223120000_admin_command_centre (admin_sales_period, admin_product_sales, admin_category_sales).
 * Dates are US business days (America/New_York), inclusive. Money is in cents ("pesewas" columns).
 */
export type SalesPeriod = {
  grossPesewas: number; refundsPesewas: number; netPesewas: number; paidOrders: number; averageOrderPesewas: number;
  customers: number; newCustomers: number; returningCustomers: number; itemsSold: number;
};

const EMPTY: SalesPeriod = { grossPesewas: 0, refundsPesewas: 0, netPesewas: 0, paidOrders: 0, averageOrderPesewas: 0, customers: 0, newCustomers: 0, returningCustomers: 0, itemsSold: 0 };

export async function getSalesPeriod(ctx: AdminContext, from: string, to: string): Promise<SalesPeriod> {
  if (ctx.mode === "preview") {
    const days = fixtureDailySales(Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1, to);
    const gross = days.reduce((s, d) => s + Number(d.grossPesewas), 0);
    const refunds = days.reduce((s, d) => s + Number(d.refundsPesewas), 0);
    const orders = days.reduce((s, d) => s + d.orders, 0);
    const customers = new Set(FIXTURE_ORDERS.map((o) => o.customer)).size;
    return { grossPesewas: gross, refundsPesewas: refunds, netPesewas: gross - refunds, paidOrders: orders, averageOrderPesewas: orders ? Math.round(gross / orders) : 0, customers, newCustomers: 2, returningCustomers: customers - 2, itemsSold: orders * 2 };
  }
  const { data, error } = await ctx.supabase.rpc("admin_sales_period", { p_from: from, p_to: to });
  if (error) throw new Error("Sales figures are temporarily unavailable.");
  const r = data?.[0];
  if (!r) return EMPTY;
  return {
    grossPesewas: Number(r.gross_collections_pesewas), refundsPesewas: Number(r.refunds_pesewas), netPesewas: Number(r.net_collections_pesewas),
    paidOrders: Number(r.paid_orders), averageOrderPesewas: Number(r.average_order_value_pesewas),
    customers: Number(r.customers_who_bought), newCustomers: Number(r.new_customers), returningCustomers: Number(r.returning_customers), itemsSold: Number(r.items_sold),
  };
}

export type ProductSale = { productId: string | null; name: string; units: number; valuePesewas: number; imageUrl: string | null };

/** Best sellers for the period, with each product's main photo. */
export async function getProductSales(ctx: AdminContext, from: string, to: string, limit = 5): Promise<ProductSale[]> {
  if (ctx.mode === "preview") {
    return (await getTopProducts(ctx, limit)).map((t) => {
      const p = FIXTURE_PRODUCTS.find((f) => f.name === t.name);
      return { productId: p?.id ?? null, name: t.name, units: t.units, valuePesewas: Number(t.valuePesewas), imageUrl: p?.imageUrl ?? null };
    });
  }
  const { data, error } = await ctx.supabase.rpc("admin_product_sales", { p_from: from, p_to: to });
  if (error) throw new Error("Best sellers are temporarily unavailable.");
  const rows = (data ?? []).slice(0, limit);
  const ids = rows.map((r) => r.product_id).filter((id): id is string => !!id);
  const photos = new Map<string, string>();
  if (ids.length) {
    const { data: imgs } = await ctx.supabase.from("product_images").select("product_id,storage_path,is_primary,sort_order").in("product_id", ids).order("is_primary", { ascending: false }).order("sort_order");
    for (const i of imgs ?? []) {
      const src = safeImageUrl(i.storage_path);
      if (src && !photos.has(i.product_id)) photos.set(i.product_id, src);
    }
  }
  return rows.map((r) => ({ productId: r.product_id, name: r.product_name, units: Number(r.units_sold), valuePesewas: Number(r.merchandise_value_pesewas), imageUrl: r.product_id ? photos.get(r.product_id) ?? null : null }));
}

export type CategorySale = { categoryId: string | null; name: string; units: number; valuePesewas: number };

export async function getCategorySales(ctx: AdminContext, from: string, to: string): Promise<CategorySale[]> {
  if (ctx.mode === "preview") {
    return (await getSalesByCategory(ctx)).map((c) => ({ categoryId: c.id, name: c.name, units: c.units, valuePesewas: Number(c.valuePesewas) }));
  }
  const { data, error } = await ctx.supabase.rpc("admin_category_sales", { p_from: from, p_to: to });
  if (error) throw new Error("Category sales are temporarily unavailable.");
  return (data ?? []).map((r) => ({ categoryId: r.category_id, name: r.category_name ?? "No category", units: Number(r.units_sold), valuePesewas: Number(r.merchandise_value_pesewas) }));
}

export type Attention = { awaitingPayment: number; toShip: number; lowStock: number };

/** Work waiting for the team: unpaid orders, paid orders not yet shipped, items at or below their reorder level. */
export async function getAttention(ctx: AdminContext): Promise<Attention> {
  if (ctx.mode === "preview") {
    return {
      awaitingPayment: FIXTURE_ORDERS.filter((o) => o.status === "pending").length,
      toShip: FIXTURE_ORDERS.filter((o) => o.status === "confirmed" || o.status === "processing").length,
      lowStock: (await getInventory(ctx, { lowOnly: true })).length,
    };
  }
  const [pending, toShip, low] = await Promise.all([
    ctx.supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
    ctx.supabase.from("orders").select("id", { count: "exact", head: true }).in("status", ["confirmed", "processing"]),
    ctx.supabase.from("v_low_stock").select("variant_id", { count: "exact", head: true }),
  ]);
  if (pending.error || toShip.error || low.error) throw new Error("Work to do is temporarily unavailable.");
  return { awaitingPayment: pending.count ?? 0, toShip: toShip.count ?? 0, lowStock: low.count ?? 0 };
}

/** The signed-in person's name from their profile (for the greeting and account menu). */
export async function getViewerName(ctx: AdminContext): Promise<string | null> {
  if (ctx.mode === "preview" || !ctx.viewer) return null;
  const { data } = await ctx.supabase.from("profiles").select("full_name").eq("id", ctx.viewer.userId).maybeSingle();
  return data?.full_name?.trim() || null;
}

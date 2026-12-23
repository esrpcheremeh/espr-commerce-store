import "server-only";
import type { AdminContext } from "@/server/auth/viewer";
import { FIXTURE_PRODUCTS } from "@/features/catalog/fixtures";

export type InventoryRow = { variantId: string; productId: string; productName: string; variantName: string; sku: string; stock: number; threshold: number; pricePesewas: string; active: boolean };

/** Low stock, one definition everywhere (matches v_low_stock): an option on sale, of a product on sale, at or below its reorder level. */
export function isLowStock(r: Pick<InventoryRow, "stock" | "threshold" | "active">): boolean {
  return r.active && r.stock <= r.threshold;
}
export type Movement = { id: string; sku: string; type: string; delta: number; reason: string | null; at: string };

/** Stock levels (product_variants, admin RLS) and the append-only movement ledger. Counts are recorded through the catalogue's stock-count action. */
export async function getInventory(ctx: AdminContext, opts: { lowOnly?: boolean; q?: string }) {
  let rows: InventoryRow[];
  if (ctx.mode === "preview") {
    rows = FIXTURE_PRODUCTS.flatMap((p, i) => p.variants.map((v, j) => ({
      variantId: v.id, productId: p.id, productName: p.name, variantName: v.name, sku: v.sku,
      stock: v.inStock ? 4 + ((i * 7 + j * 5) % 40) : 0, threshold: 5, pricePesewas: v.pricePesewas, active: true,
    })));
  } else {
    const { data, error } = await ctx.supabase
      .from("product_variants")
      .select("id,product_id,name,sku,stock_quantity,low_stock_threshold,price_pesewas,is_active,products(name,status)")
      .order("stock_quantity", { ascending: true })
      .limit(500);
    if (error) throw new Error("Inventory is temporarily unavailable.");
    rows = (data ?? []).map((v) => ({
      variantId: v.id, productId: v.product_id, productName: (v.products as { name: string } | null)?.name ?? "", variantName: v.name, sku: v.sku,
      stock: v.stock_quantity, threshold: v.low_stock_threshold, pricePesewas: String(v.price_pesewas),
      // "On sale" = the option and its product are both active (hidden and draft items are not counted as low).
      active: v.is_active && (v.products as { status: string } | null)?.status === "active",
    }));
  }
  const q = opts.q?.trim().toLowerCase();
  return rows
    .filter((r) => !opts.lowOnly || isLowStock(r))
    .filter((r) => !q || `${r.productName} ${r.variantName} ${r.sku}`.toLowerCase().includes(q))
    .sort((a, b) => a.stock - a.threshold - (b.stock - b.threshold) || a.productName.localeCompare(b.productName));
}

export async function getRecentMovements(ctx: AdminContext, limit = 20): Promise<Movement[]> {
  if (ctx.mode === "preview") return [];
  const { data, error } = await ctx.supabase
    .from("inventory_movements")
    .select("id,movement_type,quantity_delta,reason,created_at,product_variants(sku)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error("Stock movements are temporarily unavailable.");
  return (data ?? []).map((m) => ({ id: m.id, sku: (m.product_variants as { sku: string } | null)?.sku ?? "", type: m.movement_type, delta: m.quantity_delta, reason: m.reason, at: m.created_at }));
}

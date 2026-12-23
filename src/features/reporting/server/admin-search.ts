import "server-only";
import type { AdminContext } from "@/server/auth/viewer";
import { FIXTURE_PRODUCTS } from "@/features/catalog/fixtures";
import { FIXTURE_ORDERS } from "@/features/orders/fixtures";

export type SearchHit = { kind: "product" | "order" | "customer"; id: string; title: string; detail: string; href: string };

const clean = (q: string) => q.replace(/[%_\\,()]/g, "").trim();

/**
 * Admin quick search (Ctrl+K): products by name or SKU, orders by number, customers by name.
 * Reads through the admin's own RLS session; at most five hits per kind.
 */
export async function searchAdmin(ctx: AdminContext, query: string): Promise<SearchHit[]> {
  const q = clean(query).slice(0, 80);
  if (q.length < 2 && !/^\d+$/.test(q)) return [];
  const num = q.replace(/^#/, "");
  const isNumber = /^\d{1,9}$/.test(num);
  const lower = q.toLowerCase();

  if (ctx.mode === "preview") {
    return [
      ...FIXTURE_PRODUCTS.filter((p) => p.name.toLowerCase().includes(lower)).slice(0, 5).map((p) => ({ kind: "product" as const, id: p.id, title: p.name, detail: p.categoryName, href: `/admin/products/${p.id}/edit` })),
      ...FIXTURE_ORDERS.filter((o) => (isNumber && String(o.orderNumber).includes(num)) || o.customer.toLowerCase().includes(lower)).slice(0, 5).map((o) => ({ kind: "order" as const, id: o.id, title: `Order #${o.orderNumber}`, detail: `${o.customer} · ${o.city}, ${o.region}`, href: `/admin/orders/${o.id}` })),
    ];
  }

  const s = ctx.supabase;
  const [byName, bySku, orders, people] = await Promise.all([
    s.from("products").select("id,name,status").ilike("name", `%${q}%`).limit(5),
    s.from("product_variants").select("sku,product_id,products(id,name)").ilike("sku", `%${q}%`).limit(5),
    isNumber ? s.from("orders").select("id,order_number,status").eq("order_number", Number(num)).limit(5) : Promise.resolve({ data: [] as { id: string; order_number: number; status: string }[] }),
    s.from("profiles").select("id,full_name").ilike("full_name", `%${q}%`).limit(5),
  ]);

  if (byName.error || bySku.error || people.error || ("error" in orders && orders.error)) throw new Error("Search is temporarily unavailable.");
  const products = new Map<string, SearchHit>();
  for (const p of byName.data ?? []) products.set(p.id, { kind: "product", id: p.id, title: p.name, detail: p.status === "active" ? "On sale" : p.status === "draft" ? "Draft" : "Archived", href: `/admin/products/${p.id}/edit` });
  for (const v of bySku.data ?? []) {
    const p = v.products as unknown as { id: string; name: string } | null;
    if (p && !products.has(p.id)) products.set(p.id, { kind: "product", id: p.id, title: p.name, detail: `SKU ${v.sku}`, href: `/admin/products/${p.id}/edit` });
  }
  return [
    ...[...products.values()].slice(0, 5),
    ...(orders.data ?? []).map((o) => ({ kind: "order" as const, id: o.id, title: `Order #${o.order_number}`, detail: o.status.charAt(0).toUpperCase() + o.status.slice(1), href: `/admin/orders/${o.id}` })),
    ...(people.data ?? []).filter((p) => p.full_name).map((p) => ({ kind: "customer" as const, id: p.id, title: p.full_name!, detail: "Customer", href: `/admin/customers?q=${encodeURIComponent(p.full_name!)}` })),
  ];
}

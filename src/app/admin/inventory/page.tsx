import { Boxes } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";
import { AdminPageHeader, TableFrame } from "@/components/shared/admin-page";
import { AdminSearch } from "@/components/shared/admin-search";
import { EmptyState } from "@/components/shared/empty-state";
import { FilterTabs } from "@/components/shared/filter-tabs";
import { formatMoney } from "@/lib/money/format";
import { formatStoreDate } from "@/lib/time/format";
import { getInventory, getRecentMovements, isLowStock } from "@/features/inventory/server/inventory";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "Inventory" };

export default async function AdminInventoryPage({ searchParams }: { searchParams: Promise<{ filter?: string; q?: string }> }) {
  const sp = await searchParams;
  const ctx = await getAdminContext();
  const lowOnly = sp.filter === "low";
  const [rows, movements] = await Promise.all([getInventory(ctx, { lowOnly, q: sp.q }), getRecentMovements(ctx)]);
  const qs = (f?: string) => { const p = new URLSearchParams(); if (sp.q) p.set("q", sp.q); if (f) p.set("filter", f); const s = p.toString(); return s ? `/admin/inventory?${s}` : "/admin/inventory"; };
  return (
    <>
      <AdminPageHeader title="Inventory" description="Stock on hand by product option, lowest cover first." />
      <Notice className="mb-4">Stock adjustments (restock, damage, corrections) will use the audited stock-adjustment function with a required reason. They are switched on after the workflow is verified; this view is read-only.</Notice>
      <div className="mb-3"><AdminSearch placeholder="Search by product or SKU" /></div>
      <FilterTabs label="Filter inventory" active={lowOnly ? "low" : "all"} items={[{ value: "all", label: "All items", href: qs() }, { value: "low", label: "Low stock", href: qs("low") }]} />
      {rows.length === 0 ? (
        <EmptyState icon={Boxes} title={lowOnly ? "Nothing is low on stock" : "No stock items yet"}>{lowOnly ? "All items are above their reorder level." : "Stock levels appear here once products are added."}</EmptyState>
      ) : (
        <TableFrame label="Stock levels">
          <thead><tr><th scope="col">Product</th><th scope="col">SKU</th><th scope="col" className="text-right">On hand</th><th scope="col" className="text-right">Alert at</th><th scope="col">Status</th><th scope="col" className="text-right">Price</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.variantId}>
                <td><p className="font-semibold text-navy">{r.productName}</p><p className="text-xs text-muted">{r.variantName}</p></td>
                <td className="text-muted">{r.sku}</td>
                <td className="text-right font-semibold tabular-nums">{r.stock}</td>
                <td className="text-right tabular-nums text-muted">{r.threshold}</td>
                <td>{!r.active ? <Badge tone="neutral">Not on sale</Badge> : r.stock === 0 ? <Badge tone="danger">Out of stock</Badge> : isLowStock(r) ? <Badge tone="warning">Low</Badge> : <Badge tone="success">OK</Badge>}</td>
                <td className="text-right tabular-nums">{formatMoney(r.pricePesewas)}</td>
              </tr>
            ))}
          </tbody>
        </TableFrame>
      )}
      <section className="mt-8" aria-labelledby="movements">
        <h2 id="movements" className="mb-3 text-lg font-bold">Recent stock movements</h2>
        {movements.length === 0 ? (
          <p className="text-sm text-muted">No stock movements recorded yet. Every change to stock will appear here with who made it and why.</p>
        ) : (
          <TableFrame label="Recent stock movements">
            <thead><tr><th scope="col">When</th><th scope="col">SKU</th><th scope="col">Type</th><th scope="col" className="text-right">Change</th><th scope="col">Reason</th></tr></thead>
            <tbody>{movements.map((m) => <tr key={m.id}><td className="whitespace-nowrap text-muted">{formatStoreDate(m.at, true)}</td><td>{m.sku}</td><td>{m.type}</td><td className="text-right tabular-nums">{m.delta > 0 ? `+${m.delta}` : m.delta}</td><td className="text-muted">{m.reason ?? "—"}</td></tr>)}</tbody>
          </TableFrame>
        )}
      </section>
    </>
  );
}

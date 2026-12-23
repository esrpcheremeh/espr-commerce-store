import { Boxes } from "lucide-react";
import { AdminPageHeader, TableFrame } from "@/components/shared/admin-page";
import { AdminSearch } from "@/components/shared/admin-search";
import { EmptyState } from "@/components/shared/empty-state";
import { FilterTabs } from "@/components/shared/filter-tabs";
import { formatStoreDate } from "@/lib/time/format";
import { getInventory, getRecentMovements } from "@/features/inventory/server/inventory";
import { InventoryList } from "@/features/inventory/components/inventory-list";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "Inventory" };

const MOVEMENT: Record<string, string> = { restock: "Restock", adjustment: "Count", damage: "Damage", sale: "Sale", return: "Return", cancellation: "Cancelled order" };

export default async function AdminInventoryPage({ searchParams }: { searchParams: Promise<{ filter?: string; q?: string }> }) {
  const sp = await searchParams;
  const ctx = await getAdminContext();
  const lowOnly = sp.filter === "low";
  const [rows, movements] = await Promise.all([getInventory(ctx, { lowOnly, q: sp.q }), getRecentMovements(ctx)]);
  const qs = (f?: string) => { const p = new URLSearchParams(); if (sp.q) p.set("q", sp.q); if (f) p.set("filter", f); const s = p.toString(); return s ? `/admin/inventory?${s}` : "/admin/inventory"; };
  return (
    <>
      <AdminPageHeader title="Inventory" description="Lowest stock first. Click a figure to record a count." />
      <div className="mb-3"><AdminSearch placeholder="Search by product or SKU" /></div>
      <FilterTabs label="Filter inventory" active={lowOnly ? "low" : "all"} items={[{ value: "all", label: "All items", href: qs() }, { value: "low", label: "Low stock", href: qs("low") }]} />
      {rows.length === 0 ? (
        <EmptyState icon={Boxes} title={lowOnly ? "Nothing is low on stock" : "No stock items yet"}>{lowOnly ? "All items are above their reorder level." : "Stock levels appear here once products are added."}</EmptyState>
      ) : (
        <InventoryList rows={rows} />
      )}
      <section className="mt-6" aria-labelledby="movements">
        <h2 id="movements" className="mb-2 text-base font-bold text-navy">Recent stock movements</h2>
        {movements.length === 0 ? (
          <p className="text-sm text-muted">No stock movements yet.</p>
        ) : (
          <TableFrame label="Recent stock movements">
            <thead><tr><th scope="col">When</th><th scope="col">SKU</th><th scope="col">Type</th><th scope="col" className="text-right">Change</th><th scope="col">Reason</th></tr></thead>
            <tbody>{movements.map((m) => <tr key={m.id}><td className="whitespace-nowrap text-muted">{formatStoreDate(m.at, true)}</td><td>{m.sku}</td><td>{MOVEMENT[m.type] ?? m.type}</td><td className="text-right tabular-nums">{m.delta > 0 ? `+${m.delta}` : m.delta}</td><td className="text-muted">{m.reason ?? "—"}</td></tr>)}</tbody>
          </TableFrame>
        )}
      </section>
    </>
  );
}

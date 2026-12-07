import Link from "next/link";
import { Package, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AdminPageHeader, TableFrame } from "@/components/shared/admin-page";
import { EmptyState } from "@/components/shared/empty-state";
import { FilterTabs } from "@/components/shared/filter-tabs";
import { Pagination } from "@/components/shared/pagination";
import { formatMoney } from "@/lib/money/format";
import { AdminSearch } from "@/components/shared/admin-search";
import { listAdminProducts, countStarterProducts } from "@/features/catalog/server/admin-catalog";
import { RemoveStarterData } from "@/features/catalog/components/remove-starter-data";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "Products" };

const STATUS_TONE = { active: "success", draft: "neutral", archived: "warning" } as const;

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  const sp = await searchParams;
  const ctx = await getAdminContext();
  const [{ rows, total, page, pageCount }, starter] = await Promise.all([
    listAdminProducts(ctx, { q: sp.q, status: sp.status, page: Number(sp.page) || 1 }),
    countStarterProducts(ctx),
  ]);
  const active = ["draft", "active", "archived"].includes(sp.status ?? "") ? sp.status! : "all";
  const qs = (status?: string) => { const p = new URLSearchParams(); if (sp.q) p.set("q", sp.q); if (status) p.set("status", status); const s = p.toString(); return s ? `/admin/products?${s}` : "/admin/products"; };
  return (
    <>
      <AdminPageHeader title="Products" description={`${total} product${total === 1 ? "" : "s"}`} sample={ctx.mode === "preview"} actions={<Button asChild><Link href="/admin/products/new"><Plus aria-hidden /> Add product</Link></Button>} />
      {starter > 0 ? <RemoveStarterData count={starter} /> : null}
      <div className="mb-3"><AdminSearch placeholder="Search products by name" /></div>
      <FilterTabs label="Filter products by status" active={active} items={[{ value: "all", label: "All", href: qs() }, { value: "active", label: "Active", href: qs("active") }, { value: "draft", label: "Draft", href: qs("draft") }, { value: "archived", label: "Archived", href: qs("archived") }]} />
      {rows.length === 0 ? (
        <EmptyState icon={Package} title={sp.q || sp.status ? "No products match" : "No products yet"} action={sp.q || sp.status ? <Button asChild variant="outline"><Link href="/admin/products">Clear filters</Link></Button> : undefined}>
          {sp.q || sp.status ? "Try another search or status." : "Products you add will be listed here with their price, stock and status."}
        </EmptyState>
      ) : (
        <>
          <TableFrame label="Products">
            <thead><tr><th scope="col">Product</th><th scope="col">Category</th><th scope="col">Status</th><th scope="col" className="text-right">Price</th><th scope="col" className="text-right">Stock</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="hover:bg-canvas">
                  <td><p className="font-semibold text-navy">{p.name}</p><p className="text-xs text-muted">{p.variants} option{p.variants === 1 ? "" : "s"}{p.brand ? ` · ${p.brand}` : ""}</p></td>
                  <td className="text-muted">{p.category}</td>
                  <td><Badge tone={STATUS_TONE[p.status]}>{p.status[0]!.toUpperCase() + p.status.slice(1)}</Badge></td>
                  <td className="text-right tabular-nums">{p.variants > 1 ? "from " : ""}{formatMoney(p.minPricePesewas)}</td>
                  <td className="text-right tabular-nums">{p.stock}</td>
                  <td className="text-right"><Link href={`/admin/products/${p.id}/edit`} className="font-semibold text-navy hover:underline">Edit</Link></td>
                </tr>
              ))}
            </tbody>
          </TableFrame>
          <Pagination page={page} pageCount={pageCount} basePath="/admin/products" params={{ q: sp.q, status: sp.status }} />
        </>
      )}
    </>
  );
}

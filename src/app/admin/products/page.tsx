import Link from "next/link";
import { Package, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPageHeader } from "@/components/shared/admin-page";
import { EmptyState } from "@/components/shared/empty-state";
import { FilterTabs } from "@/components/shared/filter-tabs";
import { Pagination } from "@/components/shared/pagination";
import { AdminSearch } from "@/components/shared/admin-search";
import { listAdminProducts, countStarterProducts, countOutsidePhotos } from "@/features/catalog/server/admin-catalog";
import { CopyOutsidePhotos } from "@/features/catalog/components/copy-outside-photos";
import { AdminProductsList } from "@/features/catalog/components/admin-products-list";
import { RemoveStarterData } from "@/features/catalog/components/remove-starter-data";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "Products" };

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  const sp = await searchParams;
  const ctx = await getAdminContext();
  const [{ rows, total, page, pageCount }, starter, outside] = await Promise.all([
    listAdminProducts(ctx, { q: sp.q, status: sp.status, page: Number(sp.page) || 1 }),
    countStarterProducts(ctx),
    countOutsidePhotos(ctx),
  ]);
  const active = ["draft", "active", "archived"].includes(sp.status ?? "") ? sp.status! : "all";
  const qs = (status?: string) => { const p = new URLSearchParams(); if (sp.q) p.set("q", sp.q); if (status) p.set("status", status); const s = p.toString(); return s ? `/admin/products?${s}` : "/admin/products"; };
  return (
    <>
      <AdminPageHeader title="Products" description={`${total} product${total === 1 ? "" : "s"}`} actions={<Button asChild><Link href="/admin/products/new"><Plus aria-hidden /> Add product</Link></Button>} />
      {starter > 0 ? <RemoveStarterData count={starter} /> : null}
      {outside > 0 ? <CopyOutsidePhotos count={outside} /> : null}
      <div className="mb-3"><AdminSearch placeholder="Search products by name" /></div>
      <FilterTabs label="Filter products by status" active={active} items={[{ value: "all", label: "All", href: qs() }, { value: "active", label: "Active", href: qs("active") }, { value: "draft", label: "Draft", href: qs("draft") }, { value: "archived", label: "Archived", href: qs("archived") }]} />
      {rows.length === 0 ? (
        <EmptyState icon={Package} title={sp.q || sp.status ? "No products match" : "No products yet"} action={sp.q || sp.status ? <Button asChild variant="outline"><Link href="/admin/products">Clear filters</Link></Button> : undefined}>
          {sp.q || sp.status ? "Try another search or status." : "Products you add will be listed here with their price, stock and status."}
        </EmptyState>
      ) : (
        <>
          <AdminProductsList rows={rows} />
          <Pagination page={page} pageCount={pageCount} basePath="/admin/products" params={{ q: sp.q, status: sp.status }} />
        </>
      )}
    </>
  );
}

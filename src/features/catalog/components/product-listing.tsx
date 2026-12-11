import { PackageSearch } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { Button } from "@/components/ui/button";
import { listProductsWithFacets } from "../server/repository";
import { DEFAULT_PAGE_SIZE } from "../query";
import { hasFilters, listingQuery, type ListingParams } from "../listing-params";
import { ProductGrid, ProductList } from "./product-card";
import { ListingSidebar, ListingToolbar } from "./listing-controls";

export type { ListingParams };

/**
 * One listing used by /products and /categories/[slug] (no duplicate workflows), DESIGN_SYSTEM.md
 * "Product listing": filter sidebar (a drawer below 1024px), results bar with sort and grid/list
 * toggle, then the products. Everything lives in the URL.
 */
export async function ProductListing({ params, basePath, fixedCategory }: { params: ListingParams; basePath: string; fixedCategory?: string }) {
  const query = listingQuery(params, fixedCategory);
  const { page, facets } = await listProductsWithFacets(query);
  const filtered = Boolean(params.q) || hasFilters({ ...params, category: fixedCategory ? undefined : params.category });
  const from = page.total ? (page.page - 1) * DEFAULT_PAGE_SIZE + 1 : 0;
  const to = Math.min(page.page * DEFAULT_PAGE_SIZE, page.total);
  const filterCount = [!fixedCategory && params.category, params.brand, params.min || params.max, params.rating, params.stock === "in", params.deals === "1"].filter(Boolean).length;
  const list = params.view === "list";

  return (
    <div className="lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:items-start lg:gap-6 xl:grid-cols-[17rem_minmax(0,1fr)]">
      <aside aria-label="Filters" className="overflow-hidden rounded-lg border border-line bg-surface max-lg:hidden lg:sticky lg:top-24">
        <p className="bg-navy px-4 py-2.5 text-sm font-bold text-white">Filters</p>
        <ListingSidebar facets={facets} basePath={basePath} fixedCategory={fixedCategory} />
      </aside>
      <div className="min-w-0">
        <ListingToolbar total={page.total} from={from} to={to} facets={facets} basePath={basePath} fixedCategory={fixedCategory} filterCount={filterCount} />
        {page.items.length ? (
          <>
            {list ? <ProductList products={page.items} priorityCount={3} label="Products" /> : <ProductGrid products={page.items} priorityCount={4} sidebar label="Products" />}
            <Pagination page={page.page} pageCount={page.pageCount} basePath={basePath} params={{ ...params }} />
          </>
        ) : (
          <EmptyState
            icon={PackageSearch}
            title={filtered ? "No products match your search" : "No products yet"}
            action={filtered ? <Button asChild variant="outline"><Link href={basePath}>Clear search and filters</Link></Button> : undefined}
          >
            {filtered ? "Try a different word, check the spelling or remove a filter." : "Products will appear here as soon as they are published."}
          </EmptyState>
        )}
      </div>
    </div>
  );
}

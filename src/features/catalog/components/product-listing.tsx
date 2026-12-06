import { PackageSearch } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { Button } from "@/components/ui/button";
import type { ProductPage, ProductSort } from "../types";
import { listCategories, listProducts } from "../server/repository";
import { ProductGrid } from "./product-card";
import { ProductFilters } from "./product-filters";

export type ListingParams = { q?: string; category?: string; sort?: string; stock?: string; page?: string };

const SORTS: ProductSort[] = ["relevance", "price-asc", "price-desc", "name"];

/** One listing used by /products and /categories/[slug] (no duplicate workflows). */
export async function ProductListing({ params, basePath, fixedCategory, dealsOnly, emptyText }: { params: ListingParams; basePath: string; fixedCategory?: string; dealsOnly?: boolean; emptyText?: { title: string; body: string } }) {
  const sort = SORTS.includes(params.sort as ProductSort) ? (params.sort as ProductSort) : undefined;
  const [page, { categories }]: [ProductPage, Awaited<ReturnType<typeof listCategories>>] = await Promise.all([
    listProducts({ q: params.q, category: fixedCategory ?? params.category, sort, inStockOnly: params.stock === "in", dealsOnly, page: Number(params.page) || 1 }),
    listCategories(),
  ]);
  const filtered = Boolean(params.q || params.category || params.stock);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <ProductFilters categories={categories.map((c) => ({ value: c.slug, label: c.name }))} showCategory={!fixedCategory} />
        <p className="text-sm text-muted" aria-live="polite">{page.total} product{page.total === 1 ? "" : "s"}</p>
      </div>
      {page.items.length ? (
        <>
          <ProductGrid products={page.items} priorityCount={4} />
          <Pagination page={page.page} pageCount={page.pageCount} basePath={basePath} params={{ ...params }} />
        </>
      ) : (
        <EmptyState
          icon={PackageSearch}
          title={filtered ? "No products match your search" : (emptyText?.title ?? "No products yet")}
          action={filtered ? <Button asChild variant="outline"><Link href={basePath}>Clear search and filters</Link></Button> : undefined}
        >
          {filtered ? "Try a different word, check the spelling or remove a filter." : (emptyText?.body ?? "Products will appear here as soon as they are published.")}
        </EmptyState>
      )}
    </>
  );
}

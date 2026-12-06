import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, PackageSearch } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { CategoryIcon } from "@/features/catalog/components/category-icon";
import { listCategories, loadCatalog } from "@/features/catalog/server/repository";

export const metadata: Metadata = { title: "All categories" };
export const revalidate = 60;

export default async function CategoriesPage() {
  const [{ categories }, { products }] = await Promise.all([listCategories(), loadCatalog()]);
  const counts = new Map<string, number>();
  for (const p of products) if (p.categorySlug) counts.set(p.categorySlug, (counts.get(p.categorySlug) ?? 0) + 1);
  return (
    <div className="container-page py-6 md:py-8">
      <nav aria-label="Breadcrumb" className="mb-2 text-sm text-muted"><Link href="/" className="hover:underline">Home</Link> / <span aria-current="page">Categories</span></nav>
      <h1 className="mb-6 text-2xl font-bold md:text-3xl">All categories</h1>
      {categories.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => {
            const n = counts.get(c.slug) ?? 0;
            return (
              <li key={c.id}>
                <Link href={`/categories/${c.slug}`} className="flex min-h-20 items-center gap-4 rounded-xl border border-line bg-surface p-4 shadow-card hover:border-navy/30 hover:shadow-raised">
                  <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-lg bg-navy-50"><CategoryIcon slug={c.slug} className="size-6 text-navy" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-navy">{c.name}</span>
                    <span className="block text-sm text-muted">{n} product{n === 1 ? "" : "s"}</span>
                  </span>
                  <ChevronRight aria-hidden className="size-5 shrink-0 text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState icon={PackageSearch} title="No categories yet">Categories will appear here as soon as products are published.</EmptyState>
      )}
    </div>
  );
}

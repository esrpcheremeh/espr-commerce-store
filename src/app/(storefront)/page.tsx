import Link from "next/link";
import { ArrowRight, ChevronRight, LayoutGrid, PackageSearch } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Notice } from "@/components/ui/notice";
import { CategoryIcon } from "@/features/catalog/components/category-icon";
import { ProductGrid, ProductRail } from "@/features/catalog/components/product-card";
import { SearchBox } from "@/features/catalog/components/search-box";
import { getDeals, getFeaturedProducts, listCategories } from "@/features/catalog/server/repository";
import { HeroCarousel } from "@/features/marketing/components/hero-carousel";
import { TrustStrip } from "@/features/marketing/components/trust-strip";

const viewAll = "inline-flex items-center gap-1 text-base font-semibold text-orange-700 hover:underline md:text-lg";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const [{ notice }, featured, deals, { categories }] = await Promise.all([searchParams, getFeaturedProducts(6), getDeals(8), listCategories()]);
  return (
    <>
      {notice === "admin-only" ? (
        <div className="container-page pt-4"><Notice tone="warning" role="alert" title="Admin access required">Your account does not have access to the admin workspace.</Notice></div>
      ) : null}

      <div className="container-page grid gap-6 pt-3 lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:pt-6 xl:grid-cols-[17rem_minmax(0,1fr)]">
        {categories.length ? (
          <nav aria-labelledby="all-cats" className="hidden self-start overflow-hidden rounded-xl border border-line bg-surface shadow-card lg:block">
            <Link id="all-cats" href="/categories" className="flex h-12 items-center gap-3 bg-navy px-4 font-semibold text-white hover:bg-navy-700">
              <LayoutGrid aria-hidden className="size-5" /> All Categories
            </Link>
            <ul className="divide-y divide-line">
              {categories.slice(0, 9).map((c) => (
                <li key={c.id}>
                  <Link href={`/categories/${c.slug}`} className="flex min-h-11 items-center gap-3 px-4 text-[0.9375rem] text-ink hover:bg-navy-50 hover:text-navy">
                    <CategoryIcon slug={c.slug} className="size-5 shrink-0 text-navy" />
                    <span className="min-w-0 flex-1 truncate">{c.name}</span>
                    <ChevronRight aria-hidden className="size-4 shrink-0 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        <div className="min-w-0 space-y-4">
          <div className="hidden lg:block"><SearchBox size="lg" withButton /></div>
          <HeroCarousel showDeals={deals.products.length > 0} />
          <TrustStrip className="hidden md:grid" />
        </div>
      </div>

      {categories.length ? (
        <section className="container-page pt-6 lg:hidden" aria-labelledby="cat-heading">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="cat-heading" className="text-lg font-bold">Shop by Category</h2>
            <Link href="/categories" className={viewAll}>View All <ArrowRight aria-hidden className="size-4" /></Link>
          </div>
          <ul className="grid grid-cols-5 gap-1.5 rounded-xl bg-canvas p-1.5 sm:gap-2">
            {categories.slice(0, 4).map((c) => (
              <li key={c.id} className="min-w-0">
                <Link href={`/categories/${c.slug}`} className="flex h-full min-h-20 flex-col items-center justify-start gap-1.5 rounded-lg bg-surface px-1 py-2.5 text-center hover:bg-navy-50">
                  <CategoryIcon slug={c.slug} className="size-7 text-navy" />
                  <span className="line-clamp-2 text-[0.6875rem] leading-tight text-ink sm:text-xs">{c.name}</span>
                </Link>
              </li>
            ))}
            <li className="min-w-0">
              <Link href="/categories" className="flex h-full min-h-20 flex-col items-center justify-start gap-1.5 rounded-lg bg-surface px-1 py-2.5 text-center hover:bg-navy-50">
                <LayoutGrid aria-hidden className="size-7 text-navy" strokeWidth={1.6} />
                <span className="line-clamp-2 text-[0.6875rem] leading-tight text-ink sm:text-xs">All Categories</span>
              </Link>
            </li>
          </ul>
        </section>
      ) : null}

      {deals.products.length ? (
        <section className="container-page pt-6 lg:hidden" aria-labelledby="deals-heading">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="deals-heading" className="text-lg font-bold">Deals for You</h2>
            <Link href="/deals" className={viewAll}>View All <ArrowRight aria-hidden className="size-4" /></Link>
          </div>
          <ProductRail products={deals.products} label="Deals for you" />
        </section>
      ) : null}

      <section className="container-page pt-6 lg:pt-8" aria-labelledby="featured-heading">
        <div className="mb-3 flex items-center justify-between gap-3 md:mb-4">
          <h2 id="featured-heading" className="text-lg font-bold md:text-2xl lg:text-[1.75rem]">Featured Products</h2>
          {featured.products.length ? (
            <Link href="/products" className={viewAll}>
              <span>View All<span className="hidden sm:inline"> Products</span></span> <ArrowRight aria-hidden className="size-4" />
            </Link>
          ) : null}
        </div>
        {featured.products.length ? (
          <ProductGrid products={featured.products} priorityCount={6} wide />
        ) : (
          <EmptyState icon={PackageSearch} title="Our catalogue is being prepared">
            Products will appear here as soon as they are published. Please check back soon.
          </EmptyState>
        )}
      </section>

      <section className="container-page pt-8 md:hidden" aria-label="Why shop with ESPR">
        <TrustStrip />
      </section>
    </>
  );
}

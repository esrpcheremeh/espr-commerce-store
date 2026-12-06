import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Info, LayoutGrid, PackageSearch } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { AdminOnlyNotice } from "@/components/shared/admin-only-notice";
import { CategoryIcon } from "@/features/catalog/components/category-icon";
import { ProductGrid } from "@/features/catalog/components/product-card";
import { SearchBox } from "@/features/catalog/components/search-box";
import { getCategorySections, getDeals } from "@/features/catalog/server/repository";
import { HeroCarousel } from "@/features/marketing/components/hero-carousel";
import { TrustStrip } from "@/features/marketing/components/trust-strip";

const viewAll = "inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-orange-700 hover:underline md:text-base";

export const revalidate = 60;

export default async function HomePage() {
  const [{ sections, source }, deals] = await Promise.all([getCategorySections(4), getDeals(1)]);
  const categories = sections.map((s) => s.category);
  return (
    <>
      <Suspense fallback={null}><AdminOnlyNotice /></Suspense>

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
          <TrustStrip />
        </div>
      </div>

      {source === "preview-fixture" ? (
        <p className="container-page mt-4 flex items-start gap-2 text-xs text-muted md:text-sm" data-demo-notice>
          <Info aria-hidden className="mt-px size-4 shrink-0 text-navy" />
          <span><strong className="font-semibold text-ink">Demo products and prices.</strong> Examples for reviewing the design, not ESPR stock.</span>
        </p>
      ) : null}

      {categories.length ? (
        <>
          <section className="container-page pt-6 lg:pt-8" aria-labelledby="cat-heading">
            <div className="mb-3 flex items-center justify-between gap-3 md:mb-4">
              <h2 id="cat-heading" className="text-lg font-bold md:text-2xl">Shop by Category</h2>
              <Link href="/categories" className={viewAll}>View All <ArrowRight aria-hidden className="size-4" /></Link>
            </div>
            <ul className="-mx-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-5 sm:px-0 md:gap-4">
              {categories.map((c) => (
                <li key={c.id} className="w-[30%] max-w-32 min-w-24 shrink-0 snap-start sm:w-auto sm:max-w-none sm:min-w-0">
                  <Link href={`/categories/${c.slug}`} className="group block overflow-hidden rounded-xl border border-line bg-surface shadow-card hover:shadow-raised">
                    <span className="block aspect-square overflow-hidden bg-canvas">
                      {c.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- same images as product cards (see ProductImage)
                        <img src={c.imageUrl} alt="" loading="lazy" className="size-full object-cover transition-transform group-hover:scale-105" />
                      ) : (
                        <span className="flex size-full items-center justify-center"><CategoryIcon slug={c.slug} className="size-10 text-navy" /></span>
                      )}
                    </span>
                    <span className="block truncate px-2 py-2 text-center text-xs font-semibold text-ink md:text-sm">{c.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <nav className="container-page pt-6" aria-labelledby="featured-cats">
            <h2 id="featured-cats" className="mb-3 text-lg font-bold md:text-2xl">Featured Categories</h2>
            <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
              {categories.map((c, i) => (
                <li key={c.id} className="shrink-0">
                  <a
                    href={`#cat-${c.slug}`}
                    className={
                      i === 0
                        ? "inline-flex h-10 items-center gap-2 rounded-full bg-navy px-4 text-sm font-semibold text-white hover:bg-navy-700"
                        : "inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium text-ink hover:border-navy hover:text-navy"
                    }
                  >
                    <CategoryIcon slug={c.slug} className="size-4" />
                    {c.name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {sections.map(({ category: c, products }, i) => (
            <section key={c.id} id={`cat-${c.slug}`} className="container-page scroll-mt-24 pt-8" aria-labelledby={`h-${c.slug}`}>
              <div className="mb-3 flex items-center justify-between gap-3 md:mb-4">
                <h2 id={`h-${c.slug}`} className="flex min-w-0 items-center gap-2 text-lg font-bold md:text-2xl">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-navy-50 md:size-9">
                    <CategoryIcon slug={c.slug} className="size-4.5 text-navy md:size-5" />
                  </span>
                  <span className="truncate">{c.name}</span>
                </h2>
                <Link href={`/categories/${c.slug}`} className={viewAll} aria-label={`View all ${c.name}`}>
                  View All <ArrowRight aria-hidden className="size-4" />
                </Link>
              </div>
              <ProductGrid products={products} priorityCount={i === 0 ? 4 : 0} fourUp label={`${c.name} products`} />
            </section>
          ))}
        </>
      ) : (
        <section className="container-page pt-8">
          <EmptyState icon={PackageSearch} title="Our catalogue is being prepared">
            Products will appear here as soon as they are published. Please check back soon.
          </EmptyState>
        </section>
      )}
    </>
  );
}

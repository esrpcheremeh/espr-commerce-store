import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronRight, LayoutGrid, PackageSearch } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { AdminOnlyNotice } from "@/components/shared/admin-only-notice";
import { CategoryIcon } from "@/features/catalog/components/category-icon";
import { ProductGrid } from "@/features/catalog/components/product-card";
import { SearchBox } from "@/features/catalog/components/search-box";
import { getCategorySections, getDeals } from "@/features/catalog/server/repository";
import { HeroCarousel } from "@/features/marketing/components/hero-carousel";
import { TrustStrip } from "@/features/marketing/components/trust-strip";
import { categoryArt, categoryTone } from "@/features/marketing/home-art";
import { cn } from "@/lib/cn";

const viewAll = "inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-accent-700 hover:underline md:text-base";

export const revalidate = 60;

export default async function HomePage() {
  const [{ sections }, deals] = await Promise.all([getCategorySections(4), getDeals(1)]);
  const categories = sections.map((s) => s.category);
  return (
    <>
      <Suspense fallback={null}><AdminOnlyNotice /></Suspense>

      {/* Top block (DESIGN_SYSTEM.md, Layout standards): the sidebar spans exactly the search bar plus the
          banner, so their top and bottom edges line up; the trust strip runs the full width below both. */}
      <div className={cn("container-page grid gap-4 pt-3 lg:gap-5 lg:pt-6", categories.length > 0 && "lg:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[20rem_minmax(0,1fr)]")}>
        {categories.length ? (
          <nav aria-labelledby="all-cats" className="hidden flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-card lg:flex">
            <Link id="all-cats" href="/categories" className="flex h-[3.75rem] shrink-0 items-center gap-3 bg-navy px-5 text-lg font-bold text-white hover:bg-navy-700 xl:h-[4.25rem] xl:text-xl">
              <LayoutGrid aria-hidden className="size-6" /> All Categories
            </Link>
            <ul className="flex flex-1 flex-col divide-y divide-line">
              {categories.slice(0, 9).map((c) => (
                <li key={c.id} className="flex max-h-[4.5rem] flex-1">
                  <Link href={`/categories/${c.slug}`} className="flex min-h-12 w-full items-center gap-3 px-4 text-[0.9375rem] font-semibold text-navy hover:bg-navy-50 xl:gap-3.5 xl:px-5 xl:text-base 2xl:text-lg">
                    <CategoryIcon slug={c.slug} className="size-6 shrink-0 text-navy xl:size-7" />
                    <span className="min-w-0 flex-1 leading-tight">{c.name}</span>
                    <ChevronRight aria-hidden className="size-5 shrink-0 text-navy" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        <div className="min-w-0 space-y-4 lg:space-y-5">
          <div className="hidden lg:block"><SearchBox size="lg" withButton detached /></div>
          <HeroCarousel showDeals={deals.products.length > 0} />
        </div>

        <TrustStrip className={cn(categories.length > 0 && "lg:col-span-2")} />
      </div>

      {categories.length ? (
        <>
          <section className="container-page pt-6 lg:pt-7" aria-labelledby="cat-heading">
            <div className="mb-3 flex items-center justify-between gap-3 rounded-xl bg-[linear-gradient(90deg,var(--color-navy)_0%,var(--color-royal)_100%)] px-4 py-2.5 shadow-card md:mb-4 md:px-6 md:py-3">
              <h2 id="cat-heading" className="text-lg font-bold text-white md:text-2xl xl:text-[1.75rem]">Shop by Category</h2>
              <Link href="/categories" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-white hover:underline md:text-base xl:text-lg">
                View All<span className="hidden sm:inline"> Categories</span> <ArrowRight aria-hidden className="size-4 md:size-5" />
              </Link>
            </div>
            <ul className={cn("grid grid-cols-2 gap-3 md:gap-4", categories.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3", categories.length > 4 && "xl:grid-cols-5")}>
              {categories.map((c, i) => {
                const art = categoryArt(c.slug);
                return (
                  <li key={c.id} className="min-w-0">
                    <Link href={`/categories/${c.slug}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white shadow-card transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-0.5 hover:shadow-raised motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                      <span className={cn("relative block aspect-[8/3] overflow-hidden after:pointer-events-none after:absolute after:inset-0 after:shadow-[inset_0_-10px_14px_-12px_rgb(8_45_85/0.18)]", categoryTone(c.slug, i))}>
                        {art ? (
                          <Image src={art} alt="" sizes="(min-width: 1024px) 25vw, 50vw" className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
                        ) : c.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element -- same images as product cards (see ProductImage)
                          <img src={c.imageUrl} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
                        ) : (
                          <span className="flex size-full items-center justify-center"><CategoryIcon slug={c.slug} className="size-10 text-white drop-shadow-sm" /></span>
                        )}
                      </span>
                      <span className="flex min-h-14 flex-1 items-center gap-2.5 border-t border-white bg-white px-3 py-2 md:min-h-16 md:gap-3 md:px-4 xl:px-5">
                        <CategoryIcon slug={c.slug} className="hidden size-6 shrink-0 text-navy sm:block md:size-8" />
                        <span className="min-w-0 flex-1 text-sm leading-tight font-bold text-navy md:text-base xl:text-lg 2xl:text-xl">{c.name}</span>
                        <span aria-hidden className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-white shadow-card transition-transform group-hover:translate-x-0.5 md:size-8">
                          <ChevronRight className="size-4 md:size-5" strokeWidth={2.5} />
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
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

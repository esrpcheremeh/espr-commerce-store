import Link from "next/link";
import { ArrowRight, PackageSearch, ShoppingBag, ClipboardCheck, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { DeliveryInfo } from "@/components/shared/delivery-info";
import { Notice } from "@/components/ui/notice";
import { ProductGrid } from "@/features/catalog/components/product-card";
import { getFeaturedProducts, listCategories } from "@/features/catalog/server/repository";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const [{ notice }, featured, { categories }] = await Promise.all([searchParams, getFeaturedProducts(8), listCategories()]);
  const steps = [
    { Icon: ShoppingBag, title: "Shop", text: "Browse and search the catalogue with clear cedi prices and stock." },
    { Icon: ClipboardCheck, title: "Order", text: "Check out with your Ghana address and pay by Mobile Money or card." },
    { Icon: Truck, title: "Receive", text: "Follow your order from confirmation to delivery at your door." },
  ];
  return (
    <>
      {notice === "admin-only" ? (
        <div className="container-page pt-4"><Notice tone="warning" role="alert" title="Admin access required">Your account does not have access to the admin workspace.</Notice></div>
      ) : null}

      <section className="bg-navy text-white">
        <div className="container-page grid items-center gap-8 py-10 md:grid-cols-[1.2fr_1fr] md:py-16">
          <div>
            <p className="mb-3 text-xs font-semibold tracking-[0.2em] text-orange">SHOP • ORDER • RECEIVE</p>
            <h1 className="text-3xl leading-tight font-extrabold text-white md:text-5xl">Everyday essentials, delivered across Ghana.</h1>
            <p className="mt-4 max-w-xl text-base text-white/80 md:text-lg">
              Quality products at clear prices in Ghana cedis, with checkout and delivery made for Ghana.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link href="/products">Shop all products <ArrowRight aria-hidden /></Link></Button>
              {categories[0] ? (
                <Button asChild size="lg" variant="outline" className="border-white/40 bg-transparent text-white hover:bg-white/10">
                  <Link href={`/categories/${categories[0].slug}`}>Browse {categories[0].name}</Link>
                </Button>
              ) : null}
            </div>
          </div>
          <ol className="grid gap-3">
            {steps.map(({ Icon, title, text }, i) => (
              <li key={title} className="flex items-start gap-4 rounded-lg bg-white/[0.06] p-4 ring-1 ring-white/10">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-orange text-navy"><Icon aria-hidden className="size-5" /></span>
                <div>
                  <p className="font-semibold text-white"><span className="sr-only">Step {i + 1}: </span>{title}</p>
                  <p className="text-sm text-white/75">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {categories.length ? (
        <section className="container-page py-10" aria-labelledby="cat-heading">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 id="cat-heading" className="text-xl font-bold md:text-2xl">Shop by category</h2>
          </div>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {categories.map((c) => (
              <li key={c.id}>
                <Link href={`/categories/${c.slug}`} className="flex h-full min-h-24 flex-col justify-between rounded-lg border border-line bg-canvas p-4 hover:border-navy/40 hover:bg-navy-50">
                  <span className="font-semibold text-navy">{c.name}</span>
                  {c.description ? <span className="mt-1 line-clamp-2 text-xs text-muted">{c.description}</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="container-page py-4" aria-labelledby="featured-heading">
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 id="featured-heading" className="text-xl font-bold md:text-2xl">Featured products</h2>
          {featured.products.length ? <Link href="/products" className="text-sm font-semibold text-navy hover:underline">View all</Link> : null}
        </div>
        {featured.products.length ? (
          <ProductGrid products={featured.products} priorityCount={4} />
        ) : (
          <EmptyState icon={PackageSearch} title="Our catalogue is being prepared">
            Products will appear here as soon as they are published. Please check back soon.
          </EmptyState>
        )}
      </section>

      <section className="container-page py-10" aria-labelledby="delivery-heading">
        <h2 id="delivery-heading" className="sr-only">Delivery and payment</h2>
        <div className="rounded-lg border border-line bg-canvas p-5 md:p-6"><DeliveryInfo /></div>
      </section>
    </>
  );
}

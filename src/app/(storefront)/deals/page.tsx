import type { Metadata } from "next";
import Link from "next/link";
import { Flame, Tag } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ProductGrid } from "@/features/catalog/components/product-card";
import { getDeals } from "@/features/catalog/server/repository";

export const metadata: Metadata = { title: "Deals" };
// Pre-rendered and served from the CDN; refreshed in the background at most every minute.
export const revalidate = 60;

/** Products whose catalogue compare-at price is above the selling price. No invented discounts. */
export default async function DealsPage() {
  const { products } = await getDeals(48);
  return (
    <div className="container-page py-6 md:py-8">
      <nav aria-label="Breadcrumb" className="mb-2 text-sm text-muted"><Link href="/" className="hover:underline">Home</Link> / <span aria-current="page">Deals</span></nav>
      <div className="mb-6 flex items-end justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-bold md:text-3xl"><Flame aria-hidden className="size-7 fill-accent text-accent-600" /> Deals</h1>
        <p className="text-sm text-muted">{products.length} product{products.length === 1 ? "" : "s"}</p>
      </div>
      {products.length ? (
        <ProductGrid products={products} priorityCount={4} wide />
      ) : (
        <EmptyState icon={Tag} title="No deals right now">Reduced prices will appear here when they are available.</EmptyState>
      )}
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Flame } from "lucide-react";
import { ProductListing, type ListingParams } from "@/features/catalog/components/product-listing";
import { normaliseQuery } from "@/features/catalog/query";

export const metadata: Metadata = { title: "Deals" };

/** Products whose catalogue compare-at price is above the selling price. No invented discounts. */
export default async function DealsPage({ searchParams }: { searchParams: Promise<ListingParams> }) {
  const params = await searchParams;
  return (
    <div className="container-page py-6 md:py-8">
      <nav aria-label="Breadcrumb" className="mb-2 text-sm text-muted"><Link href="/" className="hover:underline">Home</Link> / <span aria-current="page">Deals</span></nav>
      <h1 className="mb-6 flex items-center gap-2 text-2xl font-bold md:text-3xl"><Flame aria-hidden className="size-7 fill-orange text-orange-600" /> Deals</h1>
      <ProductListing
        params={{ ...params, q: normaliseQuery(params.q) }}
        basePath="/deals"
        dealsOnly
        emptyText={{ title: "No deals right now", body: "Reduced prices will appear here when they are available." }}
      />
    </div>
  );
}

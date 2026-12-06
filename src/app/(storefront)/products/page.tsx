import type { Metadata } from "next";
import Link from "next/link";
import { ProductListing, type ListingParams } from "@/features/catalog/components/product-listing";
import { normaliseQuery } from "@/features/catalog/query";

export const metadata: Metadata = { title: "All products" };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<ListingParams> }) {
  const params = await searchParams;
  const q = normaliseQuery(params.q);
  return (
    <div className="container-page py-8">
      <nav aria-label="Breadcrumb" className="mb-2 text-sm text-muted"><Link href="/" className="hover:underline">Home</Link> / <span aria-current="page">Products</span></nav>
      <h1 className="mb-6 text-2xl font-bold md:text-3xl">{q ? <>Results for “{q}”</> : "All products"}</h1>
      <ProductListing params={{ ...params, q }} basePath="/products" />
    </div>
  );
}

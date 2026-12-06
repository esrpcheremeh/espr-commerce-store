import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductListing, type ListingParams } from "@/features/catalog/components/product-listing";
import { listCategories } from "@/features/catalog/server/repository";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<ListingParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { categories } = await listCategories();
  return { title: categories.find((c) => c.slug === slug)?.name ?? "Category" };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ slug }, sp, { categories }] = await Promise.all([params, searchParams, listCategories()]);
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();
  return (
    <div className="container-page py-8">
      <nav aria-label="Breadcrumb" className="mb-2 text-sm text-muted">
        <Link href="/" className="hover:underline">Home</Link> / <Link href="/products" className="hover:underline">Products</Link> / <span aria-current="page">{category.name}</span>
      </nav>
      <h1 className="text-2xl font-bold md:text-3xl">{category.name}</h1>
      {category.description ? <p className="mt-1 mb-6 text-muted">{category.description}</p> : <div className="mb-6" />}
      <ProductListing params={sp} basePath={`/categories/${slug}`} fixedCategory={slug} />
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeliveryInfo } from "@/components/shared/delivery-info";
import { ProductImage } from "@/features/catalog/components/product-image";
import { PurchasePanel } from "@/features/catalog/components/purchase-panel";
import { ProductGrid } from "@/features/catalog/components/product-card";
import { getProductBySlug, getRelatedProducts, loadCatalog } from "@/features/catalog/server/repository";

type Props = { params: Promise<{ slug: string }> };

// Pre-rendered and served from the CDN; refreshed in the background at most every minute.
export const revalidate = 60;

export async function generateStaticParams() {
  const { products } = await loadCatalog().catch(() => ({ products: [] }));
  return products.slice(0, 200).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await getProductBySlug(slug);
  return product ? { title: product.name, description: product.description ?? undefined } : { title: "Product not found" };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const { product, source } = await getProductBySlug(slug);
  if (!product) notFound();
  const related = await getRelatedProducts(product);
  return (
    <div className="container-page py-6 md:py-10">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
        <Link href="/" className="hover:underline">Home</Link> /{" "}
        {product.categorySlug ? <Link href={`/categories/${product.categorySlug}`} className="hover:underline">{product.categoryName}</Link> : product.categoryName} /{" "}
        <span aria-current="page">{product.name}</span>
      </nav>
      <div className="grid gap-6 md:grid-cols-2 md:gap-10">
        <ProductImage src={product.imageUrl} alt={product.name} priority className="rounded-lg border border-line" />
        <div className="min-w-0">
          {product.brand ? <p className="text-sm font-medium text-muted">{product.brand}</p> : null}
          <h1 className="mt-1 text-2xl font-bold md:text-3xl">{product.name}</h1>
          <div className="mt-5"><PurchasePanel product={product} sample={source === "preview-fixture"} /></div>
          {product.description ? (
            <section className="mt-8" aria-labelledby="desc">
              <h2 id="desc" className="mb-2 text-base font-semibold">Description</h2>
              <p className="text-sm leading-relaxed whitespace-pre-line text-ink">{product.description}</p>
            </section>
          ) : null}
          <section className="mt-8 rounded-lg border border-line p-4" aria-labelledby="delivery">
            <h2 id="delivery" className="mb-3 text-base font-semibold">Delivery and payment</h2>
            <DeliveryInfo compact />
          </section>
        </div>
      </div>
      {related.length ? (
        <section className="mt-12" aria-labelledby="related">
          <h2 id="related" className="mb-4 text-xl font-bold">More in {product.categoryName}</h2>
          <ProductGrid products={related} />
        </section>
      ) : null}
    </div>
  );
}

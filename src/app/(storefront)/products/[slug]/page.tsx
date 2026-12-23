import type { Metadata } from "next";
import { plainText } from "@/features/catalog/rich-text";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ChevronRight, House, RotateCcw, Truck } from "lucide-react";
import { DeliveryInfo } from "@/components/shared/delivery-info";
import { MARKET } from "@/config/market";
import { US_RETURNS, US_WARRANTY } from "@/config/us-policies";
import { ProductGallery } from "@/features/catalog/components/product-gallery";
import { PurchasePanel } from "@/features/catalog/components/purchase-panel";
import { SelectedDiscountBadge, SelectedVariantProvider } from "@/features/catalog/components/selected-variant";
import { ProductGrid } from "@/features/catalog/components/product-card";
import { ProductTabs } from "@/features/catalog/components/product-tabs";
import { RecentlyViewed } from "@/features/catalog/components/recently-viewed";
import { getProductBySlug, getRelatedProducts, loadCatalog } from "@/features/catalog/server/repository";
import { isDeal, productPhotos } from "@/features/catalog/types";
import { Description, Specifications } from "@/features/catalog/components/product-details";
import { CardRating } from "@/features/reviews/components/card-rating";
import { ProductReviews } from "@/features/reviews/components/product-reviews";
import { listProductReviews } from "@/features/reviews/server/queries";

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
  return product ? { title: product.name, description: product.description ? plainText(product.description).slice(0, 300) : undefined } : { title: "Product not found" };
}

function ShippingReturns({ tv }: { tv: boolean }) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <h3 className="mb-3 flex items-center gap-2 text-base font-semibold"><Truck aria-hidden className="size-5" />{MARKET.id === "us" ? "Shipping" : "Delivery"}</h3>
        <DeliveryInfo compact />
        <Link href="/shipping" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-navy underline underline-offset-4">{MARKET.id === "us" ? "Read the shipping policy" : "How delivery is priced"}</Link>
      </div>
      <div>
        <h3 className="mb-3 flex items-center gap-2 text-base font-semibold"><RotateCcw aria-hidden className="size-5" />Returns</h3>
        <ul className="space-y-2 text-sm text-ink">
          {(MARKET.id === "us" ? [
            `Changed your mind? Start a return within ${US_RETURNS.days} days of delivery.`,
            `Opened TVs that work: ${US_RETURNS.tvRestockingPercent}% restocking fee. Unopened items: full refund.`,
            tv ? `TV arrived damaged or not working? Tell us within ${US_WARRANTY.deadOnArrivalHours} hours for a free replacement.` : `Damaged, defective or wrong? Tell us within ${US_RETURNS.problemReportDays} days and we will fix it at no cost to you.`,
            `ESPR ${US_WARRANTY.years}-year limited warranty on parts and labor.`,
          ] : [
            "Changed your mind? Ask for a return within 7 days of delivery.",
            "Item damaged or wrong? Tell us within 48 hours and we will fix it at no cost to you.",
            "Your money goes back the way you paid, within 5 working days.",
            "You can cancel any order before it leaves for delivery.",
          ]).map((t) => <li key={t} className="flex gap-2"><Check aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />{t}</li>)}
        </ul>
        <div className="mt-3 flex flex-wrap gap-x-5">
          <Link href="/returns" className="inline-flex min-h-11 items-center text-sm font-semibold text-navy underline underline-offset-4">Read the returns policy</Link>
          {MARKET.id === "us" ? <Link href="/warranty" className="inline-flex min-h-11 items-center text-sm font-semibold text-navy underline underline-offset-4">Read the full warranty</Link> : null}
        </div>
      </div>
    </div>
  );
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const { product } = await getProductBySlug(slug);
  if (!product) notFound();
  const [related, reviews] = await Promise.all([getRelatedProducts(product, 4), listProductReviews(product.id)]);
  const initialVariant = (product.variants.find((v) => v.inStock) ?? product.variants[0])?.id ?? "";

  return (
    <div className="container-page py-4 md:py-8">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
        <ol className="flex min-w-0 items-center gap-1">
          <li><Link href="/" className="inline-flex min-h-8 items-center hover:text-navy" aria-label="Home"><House aria-hidden className="size-4" /></Link></li>
          <li aria-hidden><ChevronRight className="size-4" /></li>
          <li className="shrink-0">{product.categorySlug ? <Link href={`/categories/${product.categorySlug}`} className="hover:text-navy hover:underline">{product.categoryName}</Link> : product.categoryName}</li>
          <li aria-hidden><ChevronRight className="size-4" /></li>
          <li className="min-w-0 truncate" aria-current="page">{product.name}</li>
        </ol>
      </nav>

      <SelectedVariantProvider initialId={initialVariant}>
        <section aria-labelledby="product-title" className="grid gap-6 md:grid-cols-2 md:gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12">
          <div className="md:sticky md:top-24 md:self-start">
            <ProductGallery photos={productPhotos(product)} name={product.name} slug={product.slug} categorySlug={product.categorySlug} badge={isDeal(product) ? <SelectedDiscountBadge product={product} initialId={initialVariant} /> : null} />
          </div>
          <div className="min-w-0">
            {product.brand ? <p className="text-sm font-medium text-muted">{product.brand}</p> : null}
            <h1 id="product-title" className="mt-1 text-2xl leading-tight font-bold md:text-3xl">{product.name}</h1>
            <div className="mt-2 flex min-h-8 items-center"><CardRating rating={reviews.length ? { average: reviews.reduce((s, r) => s + r.rating, 0) / reviews.length, count: reviews.length } : undefined} href="#reviews" /></div>
            <div className="mt-4"><PurchasePanel product={product} /></div>
          </div>
        </section>
      </SelectedVariantProvider>

      <section className="mt-8 md:mt-12" aria-label="Product details">
        <ProductTabs
          tabs={[
            { id: "description", label: "Description", content: <Description text={product.description} features={product.keyFeatures} /> },
            { id: "specifications", label: "Specifications", content: <Specifications product={product} /> },
            { id: "shipping", label: "Shipping & Returns", content: <ShippingReturns tv={product.categorySlug === "espr-tvs"} /> },
            { id: "reviews", label: reviews.length ? `Reviews (${reviews.length})` : "Reviews", content: <ProductReviews reviews={reviews} productId={product.id} slug={product.slug} productName={product.name} /> },
          ]}
        />
      </section>

      {related.length ? (
        <section className="mt-10 md:mt-12" aria-labelledby="related">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 id="related" className="text-lg font-bold md:text-xl">Similar products</h2>
            {product.categorySlug ? <Link href={`/categories/${product.categorySlug}`} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-navy hover:underline">See more<ChevronRight aria-hidden className="size-4" /></Link> : null}
          </div>
          <ProductGrid products={related} fourUp quickView label={`Similar to ${product.name}`} />
        </section>
      ) : null}

      <RecentlyViewed current={product.slug} />
    </div>
  );
}

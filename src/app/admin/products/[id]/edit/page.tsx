import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { AdminPageHeader } from "@/components/shared/admin-page";
import { ProductForm } from "@/features/catalog/components/product-form";
import { ProductPhotos } from "@/features/catalog/components/product-photos";
import { Notice } from "@/components/ui/notice";
import { getAdminProduct, listAdminCategories } from "@/features/catalog/server/admin-catalog";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "Edit product" };

export default async function EditProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const { id } = await params;
  const { created } = await searchParams;
  const ctx = await getAdminContext();
  const [product, categories] = await Promise.all([getAdminProduct(ctx, id), listAdminCategories(ctx)]);
  if (!product) notFound();
  const v = product.variants[0];
  return (
    <>
      <Link href="/admin/products" className="mb-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-navy hover:underline"><ChevronLeft aria-hidden className="size-4" /> Products</Link>
      <AdminPageHeader title={product.name} description={product.variants.length > 1 ? `${product.variants.length} options; the first option is shown below.` : undefined} sample={ctx.mode === "preview"} />
      {created ? <Notice tone="success" className="mb-4">Product created as a draft. Add a photo below, then set it to Active.</Notice> : null}
      {ctx.mode === "live" ? <div className="mb-6"><ProductPhotos productId={product.id} photos={product.photos} /></div> : null}
      <ProductForm
        mode="edit"
        productId={product.id}
        live={ctx.mode === "live"}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        initial={{
          name: product.name, slug: product.slug, categoryId: product.categoryId ?? "", brand: product.brand ?? "", status: product.status, description: product.description ?? "",
          sku: v?.sku ?? "", variantName: v?.name ?? "", price: v ? (Number(v.pricePesewas) / 100).toFixed(2) : "", threshold: String(v?.threshold ?? 5),
        }}
      />
    </>
  );
}

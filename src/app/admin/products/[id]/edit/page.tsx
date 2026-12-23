import { fromGrams, fromMillimetres } from "@/features/catalog/shipping-units";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IconBack } from "@/components/ui/icons";
import { AdminPageHeader } from "@/components/shared/admin-page";
import { ProductEditor } from "@/features/catalog/components/product-editor";
import { Notice } from "@/components/ui/notice";
import { getAdminProduct, getEditorCatalog, listAdminCategories } from "@/features/catalog/server/admin-catalog";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "Edit product" };

const money = (minor: string | null) => (minor === null ? "" : (Number(minor) / 100).toFixed(2));

export default async function EditProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string; step?: string }> }) {
  const { id } = await params;
  const { created, step } = await searchParams;
  const ctx = await getAdminContext();
  const [product, categories, catalog] = await Promise.all([getAdminProduct(ctx, id), listAdminCategories(ctx), getEditorCatalog(ctx)]);
  if (!product) notFound();
  return (
    <>
      <Link href="/admin/products" className="mb-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-navy hover:underline"><IconBack aria-hidden className="size-4" /> Products</Link>
      <AdminPageHeader title={product.name} />
      {created ? <Notice tone="success" className="mb-4">Product created as a draft. It stays hidden until you publish it.</Notice> : null}
      <ProductEditor
        key={product.id}
        mode="edit" live={ctx.mode === "live"} productId={product.id}
        status={product.status === "active" || product.status === "archived" ? product.status : "draft"}
        initialStep={Number(step) || 1}
        details={{
          name: product.name, slug: product.slug, categoryId: product.categoryId ?? "", brand: product.brand ?? "", description: product.description ?? "",
          keyFeatures: product.keyFeatures, specifications: product.specifications,
          weight: fromGrams(product.weightGrams), length: fromMillimetres(product.packageMm[0]), width: fromMillimetres(product.packageMm[1]), height: fromMillimetres(product.packageMm[2]),
        }}
        variants={product.variants.filter((v) => v.active).map((v) => ({
          key: v.id, id: v.id, name: v.name, sku: v.sku, price: money(v.pricePesewas), compareAt: money(v.compareAtPesewas),
          threshold: String(v.threshold), attributes: v.attributes, stock: v.stock, openingStock: "", cost: money(v.costPesewas),
        }))}
        photos={product.photos}
        categories={categories.filter((c) => c.active || c.id === product.categoryId).map((c) => ({ id: c.id, name: c.name, slug: c.slug }))}
        catalog={catalog}
      />
    </>
  );
}

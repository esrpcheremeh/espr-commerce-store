import Link from "next/link";
import { IconBack } from "@/components/ui/icons";
import { AdminPageHeader } from "@/components/shared/admin-page";
import { ProductEditor } from "@/features/catalog/components/product-editor";
import { getEditorCatalog, listAdminCategories } from "@/features/catalog/server/admin-catalog";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "Add product" };

export default async function NewProductPage() {
  const ctx = await getAdminContext();
  const [categories, catalog] = await Promise.all([listAdminCategories(ctx), getEditorCatalog(ctx)]);
  return (
    <>
      <Link href="/admin/products" className="mb-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-navy hover:underline"><IconBack aria-hidden className="size-4" /> Products</Link>
      <AdminPageHeader title="Add product" sample={ctx.mode === "preview"} />
      <ProductEditor
        mode="new" live={ctx.mode === "live"} status="draft" initialStep={1}
        details={{ name: "", slug: "", categoryId: "", brand: "", description: "" }} variants={[]} photos={[]}
        categories={categories.filter((c) => c.active).map((c) => ({ id: c.id, name: c.name, slug: c.slug }))} catalog={catalog}
      />
    </>
  );
}

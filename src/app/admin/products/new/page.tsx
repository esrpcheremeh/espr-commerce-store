import { EMPTY_DETAILS } from "@/features/catalog/product-schema";
import { ProductEditor } from "@/features/catalog/components/product-editor";
import { getEditorCatalog, listAdminCategories } from "@/features/catalog/server/admin-catalog";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "Add product" };

export default async function NewProductPage() {
  const ctx = await getAdminContext();
  const [categories, catalog] = await Promise.all([listAdminCategories(ctx), getEditorCatalog(ctx)]);
  return (
    <>
      <ProductEditor
        title="Add Product" mode="new" live={ctx.mode === "live"} status="draft" initialStep={1}
        details={EMPTY_DETAILS} variants={[]} photos={[]}
        categories={categories.filter((c) => c.active).map((c) => ({ id: c.id, name: c.name, slug: c.slug }))} catalog={catalog}
      />
    </>
  );
}

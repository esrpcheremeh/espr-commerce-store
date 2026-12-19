import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { AdminPageHeader } from "@/components/shared/admin-page";
import { ProductForm } from "@/features/catalog/components/product-form";
import { listAdminCategories } from "@/features/catalog/server/admin-catalog";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "Add product" };

export default async function NewProductPage() {
  const ctx = await getAdminContext();
  const categories = await listAdminCategories(ctx);
  return (
    <>
      <Link href="/admin/products" className="mb-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-navy hover:underline"><ChevronLeft aria-hidden className="size-4" /> Products</Link>
      <AdminPageHeader title="Add product" sample={ctx.mode === "preview"} />
      <ProductForm mode="new" live={ctx.mode === "live"} categories={categories.map((c) => ({ id: c.id, name: c.name }))} />
    </>
  );
}

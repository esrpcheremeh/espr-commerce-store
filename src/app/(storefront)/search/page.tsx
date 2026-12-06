import { redirect } from "next/navigation";

/** Canonical search results live at /products?q=… ; this keeps /search links working. */
export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  redirect(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
}

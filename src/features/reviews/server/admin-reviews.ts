import "server-only";
import type { AdminContext } from "@/server/auth/viewer";

export type AdminReview = {
  id: string;
  productName: string;
  productSlug: string;
  rating: number;
  title: string;
  body: string;
  authorName: string;
  verifiedPurchase: boolean;
  isHidden: boolean;
  createdAt: string;
};

/** Every review, hidden ones included, newest first (RLS: admins only). Preview mode shows none. */
export async function listAdminReviews(ctx: AdminContext, limit = 300): Promise<AdminReview[]> {
  if (ctx.mode !== "live") return [];
  const { data, error } = await ctx.supabase
    .from("product_reviews")
    .select("id,rating,title,body,author_name,verified_purchase,is_hidden,created_at,products(name,slug)")
    // Customer reviews only: pre-launch example reviews are not moderated here.
    .eq("is_example", false)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error("Reviews are temporarily unavailable.");
  return (data ?? []).map((r) => ({
    id: r.id,
    productName: r.products?.name ?? "Product",
    productSlug: r.products?.slug ?? "",
    rating: r.rating,
    title: r.title,
    body: r.body,
    authorName: r.author_name,
    verifiedPurchase: r.verified_purchase,
    isHidden: r.is_hidden,
    createdAt: r.created_at,
  }));
}

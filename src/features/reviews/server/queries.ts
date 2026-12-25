import "server-only";
import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import type { Review } from "../schema";

/** Most reviews read for one product page. Revisit with paging when a product passes this. */
const REVIEW_LIMIT = 200;

/**
 * Published reviews of one product, newest first, read as the anonymous role (RLS: visible reviews
 * only, no reviewer ids). Cached and shared; a new, edited or hidden review refreshes it ("reviews" tag).
 */
export const listProductReviews = unstable_cache(
  async (productId: string): Promise<Review[]> => {
    const env = getSupabasePublicEnv();
    if (!env) return [];
    const supabase = createClient<Database>(env.url, env.publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await supabase
      .from("product_reviews")
      .select("id,rating,title,body,author_name,verified_purchase,is_example,created_at")
      .eq("product_id", productId)
      .order("created_at", { ascending: false })
      .limit(REVIEW_LIMIT);
    // Reviews are an addition to the page: if they cannot be read, the page still renders.
    if (error) return [];
    return (data ?? []).map((r) => ({
      id: r.id, rating: r.rating, title: r.title, body: r.body, authorName: r.author_name, verifiedPurchase: r.verified_purchase, isExample: r.is_example, createdAt: r.created_at,
    }));
  },
  ["product-reviews-v2"],
  { revalidate: 60, tags: ["reviews"] },
);

"use server";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAdminContext, getViewer } from "@/server/auth/viewer";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { TablesInsert } from "@/lib/supabase/database.types";
import { defaultAuthorName } from "./rating";
import { ReviewInput } from "./schema";
import { verifyUnsubscribeToken } from "./unsubscribe-token";
import { optOutOfReviewEmails } from "./server/review-requests";

export type ReviewActionResult = { ok: boolean; message: string; fieldErrors?: Partial<Record<keyof ReviewInput, string>> };

/** Cards, product pages and the review list all show the change straight away. */
function refresh(slug?: string) {
  updateTag("reviews");
  updateTag("catalog");
  if (slug) revalidatePath(`/products/${slug}`);
}

/**
 * Posts the signed-in customer's review of a product, or updates it if they already wrote one.
 * Published at once (owner decision 2026-12-11). RLS and the database guard enforce ownership,
 * one review per customer per product, published products only and "Verified purchase".
 */
export async function saveReview(input: unknown): Promise<ReviewActionResult> {
  const parsed = ReviewInput.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: ReviewActionResult["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof ReviewInput;
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, message: "Please check your review.", fieldErrors };
  }
  const viewer = await getViewer();
  const supabase = await createSupabaseServerClient();
  if (!viewer || !supabase) return { ok: false, message: "Sign in to write a review." };
  const { productId, slug, rating, title, body, authorName } = parsed.data;

  const { data: mine, error: readError } = await supabase
    .from("product_reviews").select("id").eq("product_id", productId).eq("user_id", viewer.userId).maybeSingle();
  if (readError) return { ok: false, message: "Your review was not saved. Please try again." };
  const fields = { rating, title, body, author_name: authorName };
  const { error } = mine
    ? await supabase.from("product_reviews").update(fields).eq("id", mine.id)
    : await supabase.from("product_reviews").insert(newReview({ product_id: productId, ...fields }));
  if (error) return { ok: false, message: "Your review was not saved. Please try again." };
  refresh(slug);
  return { ok: true, message: mine ? "Your review has been updated." : "Thank you! Your review is now live." };
}

/**
 * The reviewer is never sent by the app: the database trigger `espr_product_review_guard` sets
 * `user_id` to the signed-in customer, and customers may not write that column at all.
 */
function newReview(row: Omit<TablesInsert<"product_reviews">, "user_id">) {
  return row as TablesInsert<"product_reviews">;
}

/** Deletes the signed-in customer's own review of a product. */
export async function deleteMyReview(productId: string, slug: string): Promise<ReviewActionResult> {
  if (!z.string().uuid().safeParse(productId).success || !/^[a-z0-9-]{1,120}$/.test(slug)) return { ok: false, message: "Unknown product." };
  const viewer = await getViewer();
  const supabase = await createSupabaseServerClient();
  if (!viewer || !supabase) return { ok: false, message: "Sign in to manage your review." };
  const { error } = await supabase.from("product_reviews").delete().eq("product_id", productId).eq("user_id", viewer.userId);
  if (error) return { ok: false, message: "Your review was not deleted. Please try again." };
  refresh(slug);
  return { ok: true, message: "Your review has been deleted." };
}

/** Admin: hide a review from the store, or show it again. Admins cannot change a customer's words. */
export async function setReviewHidden(id: string, hidden: boolean): Promise<ReviewActionResult> {
  const ctx = await getAdminContext();
  if (ctx.mode !== "live") return { ok: false, message: "Sign in with an admin account to do this." };
  if (!z.string().uuid().safeParse(id).success) return { ok: false, message: "Unknown review." };
  const { data, error } = await ctx.supabase.from("product_reviews").update({ is_hidden: hidden }).eq("id", id).select("product_id").maybeSingle();
  if (error || !data) return { ok: false, message: "Not saved. Please try again." };
  refresh();
  revalidatePath("/admin/reviews");
  return { ok: true, message: hidden ? "Hidden from the store." : "Shown in the store again." };
}

export type MyReview = {
  signedIn: boolean;
  /** Public name suggested for a new review: first name and last initial from the account. */
  defaultName: string;
  review: { rating: number; title: string; body: string; authorName: string; isHidden: boolean } | null;
};

/** The signed-in customer's own review of a product (including a hidden one), for the review form. */
export async function getMyReview(productId: string): Promise<MyReview> {
  const none: MyReview = { signedIn: false, defaultName: "", review: null };
  if (!z.string().uuid().safeParse(productId).success) return none;
  const viewer = await getViewer();
  const supabase = await createSupabaseServerClient();
  if (!viewer || !supabase) return none;
  const [{ data: mine }, { data: profile }] = await Promise.all([
    supabase.from("product_reviews").select("rating,title,body,author_name,is_hidden").eq("product_id", productId).eq("user_id", viewer.userId).maybeSingle(),
    supabase.from("profiles").select("full_name").eq("id", viewer.userId).maybeSingle(),
  ]);
  return {
    signedIn: true,
    defaultName: defaultAuthorName(profile?.full_name),
    review: mine ? { rating: mine.rating, title: mine.title, body: mine.body, authorName: mine.author_name, isHidden: mine.is_hidden } : null,
  };
}

/**
 * Unsubscribe button on /unsubscribe (link from a review request email). The signed token decides
 * whose emails stop; nothing else from the visitor is trusted.
 */
export async function unsubscribeFromReviewEmails(token: string): Promise<void> {
  const userId = verifyUnsubscribeToken(token, process.env.CRON_SECRET);
  const done = userId ? await optOutOfReviewEmails(userId) : false;
  redirect(done ? "/unsubscribe?done=1" : `/unsubscribe?t=${encodeURIComponent(token)}&error=1`);
}

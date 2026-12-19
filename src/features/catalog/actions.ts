"use server";
import { revalidatePath, updateTag } from "next/cache";
import { getAdminContext } from "@/server/auth/viewer";

export type RemoveStarterResult = { ok: boolean; message: string };

/**
 * Removes the starter catalogue and the test orders placed while payments were simulated
 * (public.remove_starter_data: admin only, enforced again in the database). Real products and
 * orders are never touched; starter products that a real order refers to are archived instead.
 */
export async function removeStarterData(): Promise<RemoveStarterResult> {
  const ctx = await getAdminContext();
  if (ctx.mode !== "live") return { ok: false, message: "Sign in with an admin account to do this." };
  const { data, error } = await ctx.supabase.rpc("remove_starter_data");
  if (error) return { ok: false, message: "Nothing was removed. Please try again." };
  updateTag("catalog");
  revalidatePath("/", "layout");
  const r = (data ?? {}) as { orders_removed?: number; products_removed?: number; products_archived?: number };
  const n = (x: number | undefined, one: string) => `${x ?? 0} ${one}${x === 1 ? "" : "s"}`;
  return {
    ok: true,
    message: `Removed ${n(r.products_removed, "starter product")} and ${n(r.orders_removed, "pre-launch order")}.` +
      (r.products_archived ? ` ${n(r.products_archived, "product")} kept as archived because real orders include them.` : ""),
  };
}

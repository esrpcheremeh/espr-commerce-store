"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminContext } from "@/server/auth/viewer";
import { catalogChanged } from "@/features/catalog/server/cache";

export type AdminOrderActionResult = { ok: boolean; message: string };

/** Database refusals the admin can act on; anything else gets a generic retry message. */
const KNOWN = new Set([
  "Orders only move forward", "Check the tracking number", "Add the tracking number", "Choose the shipping company", "This order is not paid or was cancelled",
  "Cancel this order instead", "Add a short reason", "No payment to refund", "Refund card payments in Stripe", "Already refunded",
  "Notes are 1 to 500 characters", "Order can no longer be cancelled", "Paid by card: cancel through the store", "Order not found",
]);
const explain = (message: string | undefined) => (message && KNOWN.has(message) ? `${message}.` : "Not saved. Please try again.");
const Id = z.uuid();

async function live() {
  const ctx = await getAdminContext();
  return ctx.mode === "live" ? ctx : null;
}

function done(id: string, message: string): AdminOrderActionResult {
  revalidatePath(`/admin/orders/${id}`);
  revalidatePath("/admin/orders");
  return { ok: true, message };
}

/** Moves a paid order forward: being prepared, shipped (with tracking number) or delivered. */
export async function fulfilOrder(id: string, status: "processing" | "shipped" | "delivered", tracking?: string, carrier?: string): Promise<AdminOrderActionResult> {
  const ctx = await live();
  if (!ctx) return { ok: false, message: "Sign in with an admin account to do this." };
  if (!Id.safeParse(id).success || !["processing", "shipped", "delivered"].includes(status)) return { ok: false, message: "Unknown order." };
  const { error } = await ctx.supabase.rpc("admin_fulfil_order", { p_order_id: id, p_status: status, p_tracking: tracking?.trim() || undefined, p_carrier: carrier || undefined });
  if (error) return { ok: false, message: explain(error.message) };
  return done(id, status === "processing" ? "Marked as being prepared." : status === "shipped" ? "Marked as shipped. The customer can track it now." : "Marked as delivered.");
}

/** Corrects the shipping company of a shipped order. */
export async function setOrderCarrier(id: string, carrier: string): Promise<AdminOrderActionResult> {
  const ctx = await live();
  if (!ctx) return { ok: false, message: "Sign in with an admin account to do this." };
  if (!Id.safeParse(id).success) return { ok: false, message: "Unknown order." };
  const { error } = await ctx.supabase.rpc("admin_fulfil_order", { p_order_id: id, p_status: "shipped", p_carrier: carrier });
  if (error) return { ok: false, message: explain(error.message) };
  return done(id, "Shipping company updated.");
}

/** Cancels an order that has not shipped; stock goes back and any payment is refunded in full. */
export async function cancelOrder(id: string): Promise<AdminOrderActionResult> {
  const ctx = await live();
  if (!ctx) return { ok: false, message: "Sign in with an admin account to do this." };
  if (!Id.safeParse(id).success) return { ok: false, message: "Unknown order." };
  const { error } = await ctx.supabase.rpc("cancel_my_order", { p_order_id: id });
  if (error) return { ok: false, message: explain(error.message) };
  catalogChanged();
  return done(id, "Order cancelled. Stock is back and the payment was refunded.");
}

/** Full refund of a shipped or delivered order (a return), optionally putting the items back in stock. */
export async function refundOrder(id: string, reason: string, restock: boolean): Promise<AdminOrderActionResult> {
  const ctx = await live();
  if (!ctx) return { ok: false, message: "Sign in with an admin account to do this." };
  if (!Id.safeParse(id).success) return { ok: false, message: "Unknown order." };
  const { error } = await ctx.supabase.rpc("admin_refund_order", { p_order_id: id, p_reason: reason.trim(), p_restock: restock });
  if (error) return { ok: false, message: explain(error.message) };
  if (restock) catalogChanged();
  return done(id, restock ? "Refunded in full. The items are back in stock." : "Refunded in full.");
}

/** Internal note on the order timeline; customers never see it. */
export async function noteOrder(id: string, note: string): Promise<AdminOrderActionResult> {
  const ctx = await live();
  if (!ctx) return { ok: false, message: "Sign in with an admin account to do this." };
  if (!Id.safeParse(id).success) return { ok: false, message: "Unknown order." };
  const { error } = await ctx.supabase.rpc("admin_note_order", { p_order_id: id, p_note: note.trim() });
  if (error) return { ok: false, message: explain(error.message) };
  return done(id, "Note added.");
}

"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { redirect } from "next/navigation";
import { getAdminContext } from "@/server/auth/viewer";
import { offerProblem } from "./offer-email";
import { verifyOffersUnsubscribeToken } from "./offers-unsubscribe-token";
import { sendCheckoutReminder, sendOffer, unsubscribeContact } from "./server/email-marketing";

const Id = z.string().uuid();

/** Admin: record that a WhatsApp message was sent, or that the customer asked to stop. RLS allows admins only. */
export async function updateReminderContact(id: string, change: "sent" | "stopped"): Promise<{ ok: boolean; message: string }> {
  const ctx = await getAdminContext();
  if (ctx.mode !== "live") return { ok: false, message: "Sign in with an admin account to do this." };
  if (!Id.safeParse(id).success) return { ok: false, message: "Unknown contact." };
  const now = new Date().toISOString();
  const patch = change === "sent" ? { last_contacted_at: now, updated_at: now } : { unsubscribed_at: now, updated_at: now };
  const { error } = await ctx.supabase.from("marketing_contacts").update(patch).eq("id", id);
  if (error) return { ok: false, message: "Not saved. Please try again." };
  revalidatePath("/admin/marketing");
  return { ok: true, message: change === "sent" ? "Marked as sent." : "Marked as stopped. We won't list them again." };
}

/** Admin: send the owner's offer email to every email subscriber. */
export async function sendOfferEmail(input: { subject: string; message: string; buttonLabel?: string; buttonPath?: string }): Promise<{ ok: boolean; message: string }> {
  const ctx = await getAdminContext();
  if (ctx.mode !== "live") return { ok: false, message: "Sign in with an admin account to do this." };
  const problem = offerProblem(input.subject ?? "", input.message ?? "");
  if (problem) return { ok: false, message: problem };
  const r = await sendOffer(ctx, { subject: input.subject, message: input.message, buttonLabel: input.buttonLabel?.slice(0, 40), buttonPath: input.buttonPath?.slice(0, 200) });
  revalidatePath("/admin/marketing");
  return r;
}

/** Admin: one reminder email about an unfinished checkout. */
export async function sendReminderEmail(id: string): Promise<{ ok: boolean; message: string }> {
  const ctx = await getAdminContext();
  if (ctx.mode !== "live") return { ok: false, message: "Sign in with an admin account to do this." };
  if (!Id.safeParse(id).success) return { ok: false, message: "Unknown contact." };
  const r = await sendCheckoutReminder(ctx, id);
  revalidatePath("/admin/marketing");
  return r;
}

/** Customer: confirm unsubscribing from marketing emails with a signed link (no sign-in). */
export async function unsubscribeFromOffers(token: string): Promise<void> {
  const id = verifyOffersUnsubscribeToken(token, process.env.CRON_SECRET);
  const ok = id ? await unsubscribeContact(id) : false;
  redirect(ok ? "/unsubscribe/offers?done=1" : `/unsubscribe/offers?t=${encodeURIComponent(token)}&error=1`);
}

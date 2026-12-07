"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminContext } from "@/server/auth/viewer";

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

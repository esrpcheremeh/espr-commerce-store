"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { SITE } from "@/config/site";
import { z } from "zod";
import { getAdminContext } from "@/server/auth/viewer";

export type TeamResult = { ok: boolean; message: string };
export type TeamRole = "owner" | "admin";

const Email = z.email().max(254);
const Role = z.enum(["owner", "admin"]);

/** Super admins only; the database checks the same rule again. */
async function owner() {
  const ctx = await getAdminContext();
  return ctx.mode === "live" && ctx.viewer.isOwner ? ctx : null;
}

function refusal(message: string | undefined): TeamResult {
  if (message?.includes("No account with that email")) return { ok: false, message: "No account uses that email yet. Ask the person to create an account in the store first, then add them here." };
  if (message?.includes("Keep at least one super admin")) return { ok: false, message: "The store needs at least one super admin." };
  if (message?.includes("Too many invites today")) return { ok: false, message: "That is a lot of invites for one day. Please try again tomorrow." };
  if (message?.includes("Unauthorized")) return { ok: false, message: "Only super admins can change the team." };
  return { ok: false, message: "Not saved. Please try again." };
}

/** Gives an existing account dashboard access as Admin or Super admin (also used to change a role). */
export async function setTeamRole(email: string, role: TeamRole): Promise<TeamResult> {
  const ctx = await owner();
  if (!ctx) return { ok: false, message: "Only super admins can change the team." };
  const e = Email.safeParse(email.trim().toLowerCase());
  if (!e.success) return { ok: false, message: "Enter a valid email." };
  if (!Role.safeParse(role).success) return { ok: false, message: "Choose Admin or Super admin." };
  const { error } = await ctx.supabase.rpc("set_admin_role", { p_email: e.data, p_role: role });
  if (error) return refusal(error.message);
  revalidatePath("/admin/team");
  return { ok: true, message: `${e.data} is now ${role === "owner" ? "a super admin" : "an admin"}.` };
}

/** Removes dashboard access. The account can still shop. */
export async function removeTeamMember(userId: string): Promise<TeamResult> {
  const ctx = await owner();
  if (!ctx) return { ok: false, message: "Only super admins can change the team." };
  if (!z.uuid().safeParse(userId).success) return { ok: false, message: "Unknown person." };
  const { error } = await ctx.supabase.rpc("remove_admin", { p_user_id: userId });
  if (error) return refusal(error.message);
  revalidatePath("/admin/team");
  return { ok: true, message: "Dashboard access removed." };
}

export type InviteResult = TeamResult & { link?: string };

/** This site's address (so links made on a preview open on that preview); the main site otherwise. */
async function siteOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host || !/^[a-z0-9.-]+(:\d+)?$/i.test(host)) return SITE.url;
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto === "http" ? "http" : "https"}://${host}`;
}

/** Creates a one-time join link for an email and role. The person opens it, signs in or creates an
 *  account with that email, and lands on the dashboard. Valid for 7 days. */
export async function createInvite(email: string, role: TeamRole): Promise<InviteResult> {
  const ctx = await owner();
  if (!ctx) return { ok: false, message: "Only super admins can change the team." };
  const e = Email.safeParse(email.trim().toLowerCase());
  if (!e.success) return { ok: false, message: "Enter a valid email." };
  if (!Role.safeParse(role).success) return { ok: false, message: "Choose Admin or Super admin." };
  const { data, error } = await ctx.supabase.rpc("create_admin_invite", { p_email: e.data, p_role: role });
  if (error || !data) return refusal(error?.message);
  revalidatePath("/admin/team");
  return { ok: true, message: `Invite link for ${e.data} is ready. Send it to them; it works once and for 7 days.`, link: `${await siteOrigin()}/join/${data}` };
}

/** Withdraws an invite link that has not been used. */
export async function revokeInvite(id: string): Promise<TeamResult> {
  const ctx = await owner();
  if (!ctx) return { ok: false, message: "Only super admins can change the team." };
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "Unknown invite." };
  const { error } = await ctx.supabase.rpc("revoke_admin_invite", { p_id: id });
  if (error) return refusal(error.message);
  revalidatePath("/admin/team");
  return { ok: true, message: "Invite withdrawn. That link no longer works." };
}

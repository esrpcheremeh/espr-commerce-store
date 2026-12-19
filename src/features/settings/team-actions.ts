"use server";
import { revalidatePath } from "next/cache";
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

"use server";
import { headers } from "next/headers";
import { z } from "zod";
import { SITE } from "@/config/site";
import type { SupabaseServerClient } from "@/lib/supabase/server";
import { getAdminContext } from "@/server/auth/viewer";
import { asRole, ROLE_NAME, type TeamData, type TeamEvent, type TeamRole } from "./team-data";
import { sendTeamEmail } from "./server/team-email-send";

/** Every result carries the fresh team from the database, so the page updates without a reload. */
export type TeamResult = { ok: boolean; message: string; team?: TeamData; link?: string };

const Email = z.email().max(254);
const Role = z.enum(["owner", "admin"]);
const Id = z.uuid();
const DENIED: TeamResult = { ok: false, message: "Only super admins can change the team." };

/** Super admins only; the database checks the same rule again in every routine. */
async function owner() {
  const ctx = await getAdminContext();
  return ctx.mode === "live" && ctx.viewer.isOwner ? ctx : null;
}

export async function loadTeam(supabase: SupabaseServerClient): Promise<TeamData | null> {
  const [team, open] = await Promise.all([supabase.rpc("admin_team"), supabase.rpc("admin_invites_open")]);
  if (team.error || open.error) return null;
  return {
    members: (team.data ?? []).map((m) => ({ userId: m.user_id, email: m.email, name: m.full_name ?? "", role: asRole(m.role), addedAt: m.added_at })),
    invites: (open.data ?? []).map((i) => ({ id: i.id, email: i.email, role: asRole(i.role), expiresAt: i.expires_at })),
  };
}

async function done(supabase: SupabaseServerClient, message: string, extra: Partial<TeamResult> = {}): Promise<TeamResult> {
  return { ok: true, message, team: (await loadTeam(supabase)) ?? undefined, ...extra };
}

function refusal(message: string | undefined): TeamResult {
  if (message?.includes("Keep at least one super admin")) return { ok: false, message: "The store needs at least one super admin." };
  if (message?.includes("Too many invites today")) return { ok: false, message: "That is a lot of invites for one day. Please try again tomorrow." };
  if (message?.includes("Enter a valid email")) return { ok: false, message: "Enter a valid email." };
  if (message?.includes("Unauthorized")) return DENIED;
  return { ok: false, message: "Not saved. Please try again." };
}

/** This site's address (links made on a preview open on that preview); the main site otherwise. */
async function siteOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host || !/^[a-z0-9.-]+(:\d+)?$/i.test(host)) return SITE.url;
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto === "http" ? "http" : "https"}://${host}`;
}

/** New one-time link for an email and role (replaces any open one); optionally emailed. */
async function issueInvite(supabase: SupabaseServerClient, email: string, role: TeamRole, invitedBy: string | null, send: boolean) {
  const { data, error } = await supabase.rpc("create_admin_invite", { p_email: email, p_role: role });
  if (error || !data) return { error: error?.message ?? "failed" } as const;
  const link = `${await siteOrigin()}/join/${data}`;
  const sent = send ? await sendTeamEmail(email, { kind: "invite", roleName: ROLE_NAME[role], url: link, invitedBy }) : false;
  return { link, sent } as const;
}

/**
 * One Invite member action: an email that already has an account is given the role at once
 * (and told by email); any other email gets a one-time invite link by email.
 */
export async function inviteMember(email: string, role: TeamRole): Promise<TeamResult> {
  const ctx = await owner();
  if (!ctx) return DENIED;
  const e = Email.safeParse(email.trim().toLowerCase());
  if (!e.success) return { ok: false, message: "Enter a valid email." };
  if (!Role.safeParse(role).success) return { ok: false, message: "Choose Admin or Super admin." };
  const by = ctx.viewer.email;

  const added = await ctx.supabase.rpc("set_admin_role", { p_email: e.data, p_role: role });
  if (!added.error) {
    const sent = await sendTeamEmail(e.data, { kind: "added", roleName: ROLE_NAME[role], url: `${await siteOrigin()}/admin`, invitedBy: by });
    return done(ctx.supabase, `${e.data} now has ${ROLE_NAME[role]} access.${sent ? " We emailed them." : ""}`);
  }
  if (!added.error.message.includes("No account with that email")) return refusal(added.error.message);

  const invite = await issueInvite(ctx.supabase, e.data, role, by, true);
  if ("error" in invite) return refusal(invite.error);
  return invite.sent
    ? done(ctx.supabase, `Invite sent to ${e.data}.`)
    : done(ctx.supabase, `Invite ready for ${e.data}, but the email could not be sent. Copy the link and send it yourself.`, { link: invite.link });
}

/** Changes a member's role. The database refuses to downgrade the last super admin. */
export async function changeMemberRole(email: string, role: TeamRole): Promise<TeamResult> {
  const ctx = await owner();
  if (!ctx) return DENIED;
  const e = Email.safeParse(email.trim().toLowerCase());
  if (!e.success || !Role.safeParse(role).success) return { ok: false, message: "Not saved. Please try again." };
  const { error } = await ctx.supabase.rpc("set_admin_role", { p_email: e.data, p_role: role });
  if (error) return refusal(error.message);
  return done(ctx.supabase, `${e.data} is now ${role === "owner" ? "a super admin" : "an admin"}.`);
}

/** Removes dashboard access. The account can still shop. */
export async function removeMember(userId: string): Promise<TeamResult> {
  const ctx = await owner();
  if (!ctx) return DENIED;
  if (!Id.safeParse(userId).success) return { ok: false, message: "Unknown person." };
  if (userId === ctx.viewer.userId) return { ok: false, message: "You cannot remove your own access." };
  const { error } = await ctx.supabase.rpc("remove_admin", { p_user_id: userId });
  if (error) return refusal(error.message);
  return done(ctx.supabase, "Dashboard access removed.");
}

async function openInvite(supabase: SupabaseServerClient, id: string) {
  if (!Id.safeParse(id).success) return null;
  const { data } = await supabase.rpc("admin_invites_open");
  return (data ?? []).find((i) => i.id === id) ?? null;
}

/** Emails a fresh link (the old one stops working). */
export async function resendInvite(id: string): Promise<TeamResult> {
  const ctx = await owner();
  if (!ctx) return DENIED;
  const inv = await openInvite(ctx.supabase, id);
  if (!inv) return { ok: false, message: "That invite is no longer open.", team: (await loadTeam(ctx.supabase)) ?? undefined };
  const r = await issueInvite(ctx.supabase, inv.email, asRole(inv.role), ctx.viewer.email, true);
  if ("error" in r) return refusal(r.error);
  return r.sent ? done(ctx.supabase, `New invite sent to ${inv.email}.`) : done(ctx.supabase, "The email could not be sent. Copy the link and send it yourself.", { link: r.link });
}

/** Makes a fresh link to copy (the old one stops working); nothing is emailed. */
export async function newInviteLink(id: string): Promise<TeamResult> {
  const ctx = await owner();
  if (!ctx) return DENIED;
  const inv = await openInvite(ctx.supabase, id);
  if (!inv) return { ok: false, message: "That invite is no longer open.", team: (await loadTeam(ctx.supabase)) ?? undefined };
  const r = await issueInvite(ctx.supabase, inv.email, asRole(inv.role), ctx.viewer.email, false);
  if ("error" in r) return refusal(r.error);
  return done(ctx.supabase, `New link for ${inv.email} is ready.`, { link: r.link });
}

/** Withdraws an invite that has not been used. */
export async function withdrawInvite(id: string): Promise<TeamResult> {
  const ctx = await owner();
  if (!ctx) return DENIED;
  if (!Id.safeParse(id).success) return { ok: false, message: "Unknown invite." };
  const { error } = await ctx.supabase.rpc("revoke_admin_invite", { p_id: id });
  if (error) return refusal(error.message);
  return done(ctx.supabase, "Invite withdrawn. That link no longer works.");
}

/** Recent team changes for one person (opened on demand in their panel). */
export async function memberHistory(userId: string): Promise<{ ok: boolean; events: TeamEvent[] }> {
  const ctx = await owner();
  if (!ctx || !Id.safeParse(userId).success) return { ok: false, events: [] };
  const { data, error } = await ctx.supabase.rpc("admin_team_history", { p_user_id: userId, p_limit: 10 });
  if (error) return { ok: false, events: [] };
  return {
    ok: true,
    events: (data ?? []).map((e) => ({ id: e.id, at: e.occurred_at, actor: e.actor_email, action: e.action, email: e.subject_email, role: e.role ? asRole(e.role) : null, previousRole: e.previous_role ? asRole(e.previous_role) : null })),
  };
}

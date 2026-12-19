import { AdminPageHeader } from "@/components/shared/admin-page";
import { Notice } from "@/components/ui/notice";
import { TeamManager, type TeamInvite, type TeamMember } from "@/features/settings/components/team-manager";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "Team" };

/** Super admins only: who can use the dashboard (Admin or Super admin). The database checks the role again. */
export default async function TeamPage() {
  const ctx = await getAdminContext();
  const allowed = ctx.mode === "live" && ctx.viewer.isOwner;
  let members: TeamMember[] = [];
  let invites: TeamInvite[] = [];
  let failed = false;
  if (allowed) {
    const [team, open] = await Promise.all([ctx.supabase.rpc("admin_team"), ctx.supabase.rpc("admin_invites_open")]);
    failed = !!team.error || !!open.error;
    members = (team.data ?? []).map((m) => ({ userId: m.user_id, email: m.email, role: m.role === "owner" ? "owner" : "admin", addedAt: m.added_at }));
    invites = (open.data ?? []).map((i) => ({ id: i.id, email: i.email, role: i.role === "owner" ? "owner" : "admin", expiresAt: i.expires_at }));
  }
  return (
    <>
      <AdminPageHeader title="Team" description="People who can use this dashboard. Admins run the store; super admins can also add and remove people." />
      {!allowed ? (
        <Notice tone="info">Only super admins can manage the team.</Notice>
      ) : failed ? (
        <Notice tone="danger" role="alert">The team list is unavailable right now. Please try again.</Notice>
      ) : (
        <TeamManager members={members} invites={invites} selfId={ctx.viewer.userId} />
      )}
    </>
  );
}

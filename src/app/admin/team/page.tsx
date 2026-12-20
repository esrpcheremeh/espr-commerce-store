import { AdminPageHeader } from "@/components/shared/admin-page";
import { Notice } from "@/components/ui/notice";
import { TeamWorkspace } from "@/features/settings/components/team-workspace";
import { loadTeam } from "@/features/settings/team-actions";
import { previewTeam } from "@/features/settings/team-fixtures";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "Team" };

/** Super admins only: who can use the dashboard (Admin or Super admin). The database checks the role again. */
export default async function TeamPage() {
  const ctx = await getAdminContext();
  if (ctx.mode === "preview") {
    const team = previewTeam();
    return <TeamWorkspace initial={team} selfId={team.members[0]?.userId ?? ""} />;
  }
  if (!ctx.viewer.isOwner) {
    return (<><AdminPageHeader title="Team" /><Notice tone="info">Only super admins can manage the team.</Notice></>);
  }
  const team = await loadTeam(ctx.supabase);
  if (!team) {
    return (<><AdminPageHeader title="Team" /><Notice tone="danger" role="alert">The team list is unavailable right now. Please try again.</Notice></>);
  }
  return <TeamWorkspace initial={team} selfId={ctx.viewer.userId} />;
}

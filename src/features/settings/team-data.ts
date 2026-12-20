/** Team workspace data: record types and pure helpers (search, pages, names, history wording). */
export type TeamRole = "owner" | "admin";
export type TeamMember = { userId: string; email: string; name: string; role: TeamRole; addedAt: string };
export type TeamInvite = { id: string; email: string; role: TeamRole; expiresAt: string };
export type TeamData = { members: TeamMember[]; invites: TeamInvite[] };
export type TeamEvent = { id: number; at: string; actor: string | null; action: string; email: string | null; role: TeamRole | null; previousRole: TeamRole | null };

export const ROLE_NAME: Record<TeamRole, string> = { owner: "Super admin", admin: "Admin" };
export const ROLE_HELP: Record<TeamRole, string> = { admin: "Runs the store: orders, products, customers.", owner: "Everything, plus adding and removing team members." };
export const TEAM_PAGE_SIZE = 10;

export const asRole = (r: string | null | undefined): TeamRole => (r === "owner" ? "owner" : "admin");

export function initials(name: string, email: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0] ?? "";
  const last = words[words.length - 1] ?? "";
  if (words.length >= 2) return (first.charAt(0) + last.charAt(0)).toUpperCase();
  if (words.length === 1) return first.slice(0, 2).toUpperCase();
  return email.replace(/[^a-z0-9]/gi, "").slice(0, 2).toUpperCase() || "?";
}

export function searchRecords<T extends { email: string; name?: string }>(rows: T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter((r) => r.email.toLowerCase().includes(q) || (r.name ?? "").toLowerCase().includes(q));
}

export function pageOf<T>(rows: T[], page: number, size = TEAM_PAGE_SIZE) {
  const pageCount = Math.max(1, Math.ceil(rows.length / size));
  const p = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  const start = (p - 1) * size;
  return { rows: rows.slice(start, start + size), page: p, pageCount, from: rows.length ? start + 1 : 0, to: Math.min(start + size, rows.length), total: rows.length };
}

export function describeEvent(e: TeamEvent): string {
  const by = e.actor ? ` by ${e.actor}` : "";
  const role = e.role ? ROLE_NAME[e.role] : "";
  switch (e.action) {
    case "team.role_set": return e.previousRole ? `Changed from ${ROLE_NAME[e.previousRole]} to ${role}${by}` : `Added as ${role}${by}`;
    case "team.removed": return `Access removed${by}`;
    case "team.invite_created": return `Invited as ${role}${by}`;
    case "team.invite_withdrawn": return `Invite withdrawn${by}`;
    case "team.invite_accepted": return `Joined as ${role} with an invite`;
    default: return "Team change";
  }
}

import type { TeamData } from "./team-data";

/** Preview deployments only (no live records): placeholder team so the workspace can be checked. */
export function previewTeam(): TeamData {
  const letters = "ABCDEFGHIJKL".split("");
  return {
    members: letters.map((l, i) => ({
      userId: `00000000-0000-4000-8000-0000000000${(i + 10).toString(16).padStart(2, "0")}`,
      email: `member.${l.toLowerCase()}@example.com`,
      name: `Team member ${l}`,
      role: i < 2 ? "owner" : "admin",
      addedAt: new Date(Date.UTC(2026, 11, 1 + i)).toISOString(),
    })),
    invites: [{ id: "00000000-0000-4000-8000-0000000000aa", email: "new.person@example.com", role: "admin", expiresAt: new Date(Date.UTC(2026, 11, 27)).toISOString() }],
  };
}

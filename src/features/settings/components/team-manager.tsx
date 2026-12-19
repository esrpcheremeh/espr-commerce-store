"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FieldHint, Input, Label, NativeSelect } from "@/components/ui/input";
import { IconDelete, IconIncrease, IconLoading } from "@/components/ui/icons";
import { removeTeamMember, setTeamRole, type TeamResult, type TeamRole } from "../team-actions";

export type TeamMember = { userId: string; email: string; role: TeamRole; addedAt: string };

const ROLE_NAME: Record<TeamRole, string> = { owner: "Super admin", admin: "Admin" };

/** Super admins add people by email, change their role or remove their access. */
export function TeamManager({ members, selfId }: { members: TeamMember[]; selfId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamRole>("admin");
  const [confirming, setConfirming] = useState<string | null>(null);
  const [result, setResult] = useState<TeamResult | null>(null);
  const owners = members.filter((m) => m.role === "owner").length;

  const run = (fn: () => Promise<TeamResult>, after?: () => void) => start(async () => {
    const r = await fn();
    setResult(r);
    if (r.ok) { after?.(); router.refresh(); }
  });

  return (
    <div className="space-y-6">
      <form className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); run(() => setTeamRole(email, role), () => setEmail("")); }}>
        <div>
          <Label htmlFor="team-email">Email</Label>
          <Input id="team-email" type="email" autoComplete="off" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
        </div>
        <div>
          <Label htmlFor="team-role">Role</Label>
          <NativeSelect id="team-role" value={role} onChange={(e) => setRole(e.target.value as TeamRole)}>
            <option value="admin">Admin</option>
            <option value="owner">Super admin</option>
          </NativeSelect>
        </div>
        <Button type="submit" disabled={pending || !email.trim()}>{pending ? <IconLoading aria-hidden className="animate-spin" /> : <IconIncrease aria-hidden />} Add to team</Button>
        <FieldHint className="sm:col-span-3">The person needs a store account with this email first. Admins run the store; super admins can also add and remove people here.</FieldHint>
      </form>

      <p role="status" aria-live="polite" className={result ? (result.ok ? "text-sm font-medium text-success" : "text-sm font-medium text-danger") : "sr-only"}>{result?.message ?? ""}</p>

      <ul className="divide-y divide-line rounded-lg border border-line bg-surface" aria-label="Team">
        {members.map((m) => {
          const lastOwner = m.role === "owner" && owners <= 1;
          return (
            <li key={m.userId} className="flex flex-wrap items-center gap-3 p-3 md:p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{m.email}{m.userId === selfId ? <span className="text-muted"> (you)</span> : null}</p>
                <p className="text-xs text-muted">{ROLE_NAME[m.role]}</p>
              </div>
              <label className="sr-only" htmlFor={`role-${m.userId}`}>Role for {m.email}</label>
              <NativeSelect id={`role-${m.userId}`} className="w-40" value={m.role} disabled={pending || lastOwner} title={lastOwner ? "The store needs at least one super admin" : undefined} onChange={(e) => run(() => setTeamRole(m.email, e.target.value as TeamRole))}>
                <option value="admin">Admin</option>
                <option value="owner">Super admin</option>
              </NativeSelect>
              {m.userId === selfId || lastOwner ? null : confirming === m.userId ? (
                <span className="flex items-center gap-2">
                  <Button type="button" size="sm" variant="danger" disabled={pending} onClick={() => run(() => removeTeamMember(m.userId), () => setConfirming(null))}>Remove access</Button>
                  <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => setConfirming(null)}>Keep</Button>
                </span>
              ) : (
                <Button type="button" size="icon" variant="ghost" className="text-danger" aria-label={`Remove ${m.email}`} title="Remove access" onClick={() => setConfirming(m.userId)}><IconDelete aria-hidden /></Button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

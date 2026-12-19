"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FieldHint, Input, Label, NativeSelect } from "@/components/ui/input";
import { IconDelete, IconDuplicate, IconIncrease, IconLink, IconLoading, IconSelected } from "@/components/ui/icons";
import { createInvite, removeTeamMember, revokeInvite, setTeamRole, type InviteResult, type TeamResult, type TeamRole } from "../team-actions";

export type TeamMember = { userId: string; email: string; role: TeamRole; addedAt: string };
export type TeamInvite = { id: string; email: string; role: TeamRole; expiresAt: string };

const ROLE_NAME: Record<TeamRole, string> = { owner: "Super admin", admin: "Admin" };

/** Super admins add people by email, change their role or remove their access. */
export function TeamManager({ members, invites, selfId }: { members: TeamMember[]; invites: TeamInvite[]; selfId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamRole>("admin");
  const [confirming, setConfirming] = useState<string | null>(null);
  const [result, setResult] = useState<TeamResult | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const owners = members.filter((m) => m.role === "owner").length;

  const run = (fn: () => Promise<TeamResult>, after?: () => void) => start(async () => {
    const r = await fn();
    setResult(r);
    if (r.ok) { after?.(); router.refresh(); }
  });
  const invite = () => start(async () => {
    const r: InviteResult = await createInvite(email, role);
    setResult(r);
    setCopied(false);
    setLink(r.ok && r.link ? r.link : null);
    if (r.ok) { setEmail(""); router.refresh(); }
  });
  const copy = async () => {
    if (!link) return;
    try { await navigator.clipboard.writeText(link); setCopied(true); } catch { setCopied(false); }
  };

  return (
    <div className="space-y-6">
      <form className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-end" onSubmit={(e) => { e.preventDefault(); run(() => setTeamRole(email, role), () => setEmail("")); }}>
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
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button type="button" disabled={pending || !email.trim()} onClick={invite}>{pending ? <IconLoading aria-hidden className="animate-spin" /> : <IconLink aria-hidden />} Create invite link</Button>
          <Button type="submit" variant="outline" disabled={pending || !email.trim()}><IconIncrease aria-hidden /> Add existing account</Button>
        </div>
        <FieldHint className="sm:col-span-2">Invite link: send it to the person; they sign in or create an account with this email and go straight to the dashboard. Add existing account: for people who already have a store account. Admins run the store; super admins can also add and remove people here.</FieldHint>
      </form>

      {link ? (
        <div className="rounded-lg border border-line bg-surface p-3 md:p-4">
          <Label htmlFor="invite-link">Invite link</Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input id="invite-link" readOnly value={link} onFocus={(e) => e.currentTarget.select()} className="font-mono text-xs" />
            <Button type="button" variant="outline" onClick={copy}>{copied ? <IconSelected aria-hidden /> : <IconDuplicate aria-hidden />} {copied ? "Copied" : "Copy link"}</Button>
          </div>
          <FieldHint>This link is shown only once. It works one time and expires in 7 days.</FieldHint>
        </div>
      ) : null}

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

      {invites.length ? (
        <section aria-labelledby="open-invites">
          <h2 id="open-invites" className="mb-2 text-base font-semibold">Invites not used yet</h2>
          <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
            {invites.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-3 p-3 md:p-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{i.email}</p>
                  <p className="text-xs text-muted">{ROLE_NAME[i.role]} · expires {new Date(i.expiresAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
                </div>
                <Button type="button" size="sm" variant="ghost" className="text-danger" disabled={pending} onClick={() => run(() => revokeInvite(i.id))}>Withdraw</Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

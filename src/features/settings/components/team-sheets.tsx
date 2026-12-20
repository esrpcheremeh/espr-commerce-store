"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { IconLoading, IconSend } from "@/components/ui/icons";
import { FieldError, FieldHint, Input, Label } from "@/components/ui/input";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { cn } from "@/lib/cn";
import { changeMemberRole, inviteMember, memberHistory, removeMember, type TeamResult } from "../team-actions";
import { describeEvent, ROLE_HELP, ROLE_NAME, type TeamEvent, type TeamMember, type TeamRole } from "../team-data";

type Run = (fn: () => Promise<TeamResult>) => void;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function RoleChoice({ name, value, onChange, disabled, note }: { name: string; value: TeamRole; onChange: (r: TeamRole) => void; disabled?: boolean; note?: string }) {
  return (
    <fieldset disabled={disabled}>
      <legend className="mb-1.5 text-sm font-semibold">Role</legend>
      <div className="space-y-2">
        {(["admin", "owner"] as const).map((r) => (
          <label key={r} className={cn("flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-navy/40", value === r ? "border-navy bg-navy-50/50" : "border-line", disabled && "cursor-not-allowed opacity-60")}>
            <input type="radio" name={name} value={r} checked={value === r} onChange={() => onChange(r)} className="mt-0.5 size-4 accent-navy" />
            <span><span className="block font-medium">{ROLE_NAME[r]}</span><span className="block text-xs text-muted">{ROLE_HELP[r]}</span></span>
          </label>
        ))}
      </div>
      {note ? <FieldHint>{note}</FieldHint> : null}
    </fieldset>
  );
}

function InviteForm({ members, busy, onSubmit, onClose }: { members: TeamMember[]; busy: boolean; onSubmit: Run; onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamRole>("admin");
  const [error, setError] = useState<string | null>(null);
  const clean = email.trim().toLowerCase();
  const existing = members.find((m) => m.email.toLowerCase() === clean);
  const same = existing?.role === role;
  return (
    <form className="flex h-full flex-col" noValidate onSubmit={(e) => {
      e.preventDefault();
      if (!EMAIL.test(clean)) return setError("Enter a valid email, like name@example.com.");
      setError(null);
      onSubmit(() => (existing ? changeMemberRole(clean, role) : inviteMember(clean, role)));
    }}>
      <div className="flex-1 space-y-5 p-4">
        <div>
          <Label htmlFor="invite-email">Email</Label>
          <Input id="invite-email" type="email" inputMode="email" autoComplete="off" autoFocus required maxLength={254} value={email}
            aria-invalid={!!error} aria-describedby="invite-email-hint" onChange={(e) => { setEmail(e.target.value); if (error) setError(null); }} placeholder="name@example.com" />
          {error ? <FieldError role="alert">{error}</FieldError> : null}
          <FieldHint id="invite-email-hint">
            {existing ? `Already on the team as ${ROLE_NAME[existing.role]}.${same ? "" : " Saving changes their role."}` : "If this email already has an account, they get access right away. Otherwise we email them an invite."}
          </FieldHint>
        </div>
        <RoleChoice name="invite-role" value={role} onChange={setRole} />
      </div>
      <div className="flex justify-end gap-2 border-t border-line p-4">
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={busy || !clean || (!!existing && same)}>
          {busy ? <IconLoading aria-hidden className="animate-spin" /> : <IconSend aria-hidden />} {existing ? "Change role" : "Send invite"}
        </Button>
      </div>
    </form>
  );
}

export function InviteSheet({ open, onClose, members, busy, onSubmit }: { open: boolean; onClose: () => void; members: TeamMember[]; busy: boolean; onSubmit: Run }) {
  return (
    <Sheet open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent side="panel" title="Invite member" description="Give someone access to this dashboard.">
        {open ? <InviteForm members={members} busy={busy} onSubmit={onSubmit} onClose={onClose} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function History({ userId }: { userId: string }) {
  const [events, setEvents] = useState<TeamEvent[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    memberHistory(userId).then((r) => { if (!live) return; setEvents(r.events); setFailed(!r.ok); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [userId]);
  return (
    <section aria-labelledby="member-history">
      <h3 id="member-history" className="mb-1.5 text-sm font-semibold">History</h3>
      {failed ? <p className="text-sm text-muted">History is unavailable right now.</p>
        : events === null ? <p className="flex items-center gap-2 text-sm text-muted"><IconLoading aria-hidden className="size-4 animate-spin" /> Loading</p>
        : events.length === 0 ? <p className="text-sm text-muted">No changes recorded yet.</p>
        : (
          <ol className="space-y-1.5 text-sm">
            {events.map((e) => (
              <li key={e.id} className="flex justify-between gap-3"><span className="min-w-0">{describeEvent(e)}</span><time className="shrink-0 text-xs text-muted" dateTime={e.at}>{new Date(e.at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</time></li>
            ))}
          </ol>
        )}
    </section>
  );
}

function MemberPanel({ member, selfId, owners, confirmRemove, busy, onAction }: { member: TeamMember; selfId: string; owners: number; confirmRemove: boolean; busy: boolean; onAction: Run }) {
  const [role, setRole] = useState<TeamRole>(member.role);
  const [confirming, setConfirming] = useState(confirmRemove);
  const lastOwner = member.role === "owner" && owners <= 1;
  const self = member.userId === selfId;
  return (
    <div className="space-y-6 p-4">
      <div>
        <p className="truncate font-medium text-navy">{member.name || member.email}{self ? <span className="text-muted"> (You)</span> : null}</p>
        {member.name ? <p className="truncate text-sm text-muted">{member.email}</p> : null}
        <p className="text-xs text-muted">Team member since {new Date(member.addedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
      </div>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onAction(() => changeMemberRole(member.email, role)); }}>
        <RoleChoice name="member-role" value={role} onChange={setRole} disabled={lastOwner || busy} note={lastOwner ? "The store needs at least one super admin, so this role cannot change." : undefined} />
        <Button type="submit" className="w-full" disabled={busy || role === member.role}>{busy && !confirming ? <IconLoading aria-hidden className="animate-spin" /> : null} Save role</Button>
      </form>
      {self || lastOwner ? null : confirming ? (
        <div role="group" aria-label="Confirm removal" className="rounded-lg border border-danger/40 bg-danger-50 p-3 text-sm">
          <p className="mb-3">Remove dashboard access for <strong>{member.email}</strong>? They can still shop with their account.</p>
          <div className="flex gap-2">
            <Button type="button" variant="danger" disabled={busy} onClick={() => onAction(() => removeMember(member.userId))}>{busy ? <IconLoading aria-hidden className="animate-spin" /> : null} Remove access</Button>
            <Button type="button" variant="ghost" disabled={busy} onClick={() => setConfirming(false)}>Keep</Button>
          </div>
        </div>
      ) : (
        <Button type="button" variant="outline" className="w-full text-danger" onClick={() => setConfirming(true)}>Remove access</Button>
      )}
      <History userId={member.userId} />
    </div>
  );
}

export function MemberSheet({ member, selfId, owners, confirmRemove, onClose, busy, onAction }: { member: TeamMember | null; selfId: string; owners: number; confirmRemove: boolean; onClose: () => void; busy: boolean; onAction: Run }) {
  return (
    <Sheet open={!!member} onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent side="panel" title="Team member" description="Role, access and history for this person.">
        {member ? <MemberPanel key={member.userId} member={member} selfId={selfId} owners={owners} confirmRemove={confirmRemove} busy={busy} onAction={onAction} /> : null}
      </SheetContent>
    </Sheet>
  );
}

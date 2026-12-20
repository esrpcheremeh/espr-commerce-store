"use client";
import { useCallback, useRef, useState, useTransition } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { AdminPageHeader } from "@/components/shared/admin-page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconBack, IconIncrease, IconNext, IconSearch } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { RowMenu } from "@/components/ui/menu";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { changeMemberRole, newInviteLink, resendInvite, withdrawInvite, type TeamResult } from "../team-actions";
import { initials, pageOf, ROLE_NAME, searchRecords, type TeamData, type TeamMember, type TeamRole } from "../team-data";
import { InviteSheet, MemberSheet } from "./team-sheets";

type Tab = "members" | "invitations";
type Params = { tab?: Tab | null; q?: string | null; page?: number | null; panel?: string | null; member?: string | null; remove?: string | null };

const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/**
 * Team workspace (owner 2026-12-20, ALL_SYSTEMS sections 5, 6 and 8): records first, actions on
 * demand. Tabs, search, page and open panel live in the address bar (Back closes a panel, links
 * and refresh keep the place). Every action returns the team from the database, which replaces
 * the lists in place; nothing is shown as saved before the database confirms it.
 */
export function TeamWorkspace({ initial, selfId }: { initial: TeamData; selfId: string }) {
  const toast = useToast();
  const path = usePathname();
  const sp = useSearchParams();
  const [team, setTeam] = useState(initial);
  const [prevInitial, setPrevInitial] = useState(initial);
  if (initial !== prevInitial) { setPrevInitial(initial); setTeam(initial); }
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const pushed = useRef(false);

  const tab: Tab = sp.get("tab") === "invitations" ? "invitations" : "members";
  const q = sp.get("q") ?? "";
  const panel = sp.get("panel");
  const memberId = sp.get("member");
  const owners = team.members.filter((m) => m.role === "owner").length;

  const setParams = useCallback((next: Params, mode: "push" | "replace" = "replace") => {
    const u = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(next)) {
      if (v === null || v === undefined || v === "" || (k === "tab" && v === "members") || (k === "page" && v === 1)) u.delete(k);
      else u.set(k, String(v));
    }
    const qs = u.toString();
    const url = qs ? `${path}?${qs}` : path;
    if (mode === "push") { window.history.pushState(null, "", url); pushed.current = true; }
    else window.history.replaceState(null, "", url);
  }, [path]);

  const openPanel = (p: Params) => setParams(p, "push");
  const closePanel = () => {
    if (pushed.current) { pushed.current = false; window.history.back(); }
    else setParams({ panel: null, member: null, remove: null });
  };

  /** Runs a server action; on success the form closes, a notification shows and the lists update. */
  const act = (key: string, fn: () => Promise<TeamResult>, after?: () => void) => {
    setBusy(key);
    start(async () => {
      const r = await fn();
      setBusy(null);
      if (r.team) setTeam(r.team);
      const link = r.link;
      toast({
        message: r.message,
        tone: r.ok ? "success" : "error",
        action: link ? { label: "Copy link", onClick: () => { void navigator.clipboard?.writeText(link).then(() => toast({ message: "Link copied." }), () => toast({ message: "Could not copy. Please try again.", tone: "error" })); } } : undefined,
      });
      if (r.ok) after?.();
    });
  };

  const members = pageOf(searchRecords(team.members, q), Number(sp.get("page") ?? 1));
  const invites = pageOf(searchRecords(team.invites, q), Number(sp.get("page") ?? 1));
  const current = tab === "members" ? members : invites;
  const openMember = team.members.find((m) => m.userId === memberId) ?? null;

  const roleMenu = (m: TeamMember) => {
    const other: TeamRole = m.role === "owner" ? "admin" : "owner";
    const lastOwner = m.role === "owner" && owners <= 1;
    const self = m.userId === selfId;
    return [
      { label: `Make ${ROLE_NAME[other].toLowerCase()}`, disabled: lastOwner, onSelect: () => act(`role:${m.userId}`, () => changeMemberRole(m.email, other)) },
      { label: "Open details", onSelect: () => openPanel({ member: m.userId }) },
      ...(self || lastOwner ? [] : [{ label: "Remove access", danger: true, onSelect: () => openPanel({ member: m.userId, remove: "1" }) }]),
    ];
  };

  return (
    <>
      <AdminPageHeader title="Team" actions={<Button type="button" onClick={() => openPanel({ panel: "invite" })}><IconIncrease aria-hidden /> Invite member</Button>} />

      <div role="tablist" aria-label="Team" className="mb-4 flex gap-6 border-b border-line">
        {(["members", "invitations"] as const).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} aria-controls="team-records" id={`tab-${t}`}
            onClick={() => setParams({ tab: t, q: null, page: null })}
            className={cn("-mb-px min-h-11 border-b-[3px] px-0.5 text-sm font-medium", tab === t ? "border-accent font-semibold text-navy" : "border-transparent text-muted hover:text-navy")}>
            {t === "members" ? `Members (${team.members.length})` : `Invitations (${team.invites.length})`}
          </button>
        ))}
      </div>

      <div id="team-records" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        <label className="relative mb-3 block">
          <span className="sr-only">{tab === "members" ? "Search members" : "Search invitations"}</span>
          <IconSearch aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <Input type="search" key={tab} defaultValue={q} placeholder={tab === "members" ? "Search by name or email" : "Search by email"} className="pl-9"
            onChange={(e) => setParams({ q: e.target.value, page: null })} />
        </label>

        {current.total === 0 ? (
          <p className="rounded-lg border border-line bg-surface p-6 text-center text-sm text-muted">
            {q ? `No ${tab === "members" ? "one" : "invite"} matches “${q}”.` : tab === "members" ? "No team members yet." : "No open invites. Use Invite member to add someone."}
          </p>
        ) : tab === "members" ? (
          <ul className="divide-y divide-line rounded-lg border border-line bg-surface" aria-label="Members">
            {members.rows.map((m) => (
              <li key={m.userId} className="flex items-center gap-3 py-2 pr-1 pl-3 md:pl-4">
                <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-navy-50 text-sm font-semibold text-navy">{initials(m.name, m.email)}</span>
                <button type="button" className="min-w-0 flex-1 py-1 text-left" onClick={() => openPanel({ member: m.userId })}>
                  <span className="block truncate font-medium text-navy">{m.name || m.email}{m.userId === selfId ? <span className="text-muted"> (You)</span> : null}</span>
                  <span className="block truncate text-xs text-muted">{m.name ? m.email : `Added ${shortDate(m.addedAt)}`}<span className="sm:hidden"> · {ROLE_NAME[m.role]}</span></span>
                </button>
                <Badge tone="navy" className="hidden sm:inline-flex">{busy === `role:${m.userId}` && pending ? "Saving…" : ROLE_NAME[m.role]}</Badge>
                <RowMenu label={`More actions for ${m.email}`} items={roleMenu(m)} disabled={pending} />
                <button type="button" aria-label={`Open ${m.email}`} className="hidden size-11 shrink-0 items-center justify-center rounded-md text-muted hover:bg-canvas hover:text-navy sm:inline-flex" onClick={() => openPanel({ member: m.userId })}>
                  <IconNext aria-hidden className="size-5" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line bg-surface" aria-label="Invitations">
            {invites.rows.map((i) => (
              <li key={i.id} className="flex items-center gap-3 py-2 pr-1 pl-3 md:pl-4">
                <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-canvas text-sm font-semibold text-muted ring-1 ring-line">{initials("", i.email)}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-navy">{i.email}</p>
                  <p className="truncate text-xs text-muted">{busy?.endsWith(i.id) && pending ? "Saving…" : `${ROLE_NAME[i.role]} · expires ${shortDate(i.expiresAt)}`}</p>
                </div>
                <RowMenu label={`More actions for the invite to ${i.email}`} disabled={pending} items={[
                  { label: "Resend invite", onSelect: () => act(`resend:${i.id}`, () => resendInvite(i.id)) },
                  { label: "Copy new link", onSelect: () => act(`link:${i.id}`, () => newInviteLink(i.id)) },
                  { label: "Withdraw", danger: true, onSelect: () => act(`withdraw:${i.id}`, () => withdrawInvite(i.id)) },
                ]} />
              </li>
            ))}
          </ul>
        )}

        {current.pageCount > 1 ? (
          <nav aria-label="Pages" className="mt-3 flex items-center justify-between text-sm text-muted">
            <span>{current.from}–{current.to} of {current.total}</span>
            <span className="flex gap-1">
              <Button type="button" variant="ghost" size="icon" aria-label="Previous page" disabled={current.page <= 1} onClick={() => setParams({ page: current.page - 1 })}><IconBack aria-hidden /></Button>
              <Button type="button" variant="ghost" size="icon" aria-label="Next page" disabled={current.page >= current.pageCount} onClick={() => setParams({ page: current.page + 1 })}><IconNext aria-hidden /></Button>
            </span>
          </nav>
        ) : null}
      </div>

      <InviteSheet open={panel === "invite"} onClose={closePanel} members={team.members} busy={pending && busy === "invite"}
        onSubmit={(fn) => act("invite", fn, closePanel)} />
      <MemberSheet member={openMember} selfId={selfId} owners={owners} confirmRemove={sp.get("remove") === "1"} onClose={closePanel} busy={pending && busy === "member"}
        onAction={(fn) => act("member", fn, closePanel)} />
    </>
  );
}

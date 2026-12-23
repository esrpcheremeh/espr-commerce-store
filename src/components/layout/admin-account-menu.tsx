"use client";
import { useRef } from "react";
import Link from "next/link";
import { DropdownMenu } from "radix-ui";
import { IconExpand, IconExternal, IconRoles, IconSettings, IconSignOut } from "@/components/ui/icons";
import { initials } from "@/features/settings/team-data";
import { signOut } from "@/features/auth/actions";

const ITEM = "flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-3 text-sm text-ink outline-none select-none data-[highlighted]:bg-canvas-admin";

/** Signed-in person: initials, name and role; opens View storefront, Settings, Team (super admins) and Log out. */
export function AdminAccountMenu({ name, email, roleLabel, isOwner, signedIn }: { name: string | null; email: string | null; roleLabel: string; isOwner: boolean; signedIn: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  const display = name ?? email ?? "Preview visitor";
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger aria-label={`Account: ${display}`} className="flex min-h-11 items-center gap-2.5 rounded-full py-1 pr-2 pl-1 text-left hover:bg-surface data-[state=open]:bg-surface">
        <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">{initials(name ?? "", email ?? "?")}</span>
        <span className="hidden min-w-0 leading-tight sm:block">
          <span className="block max-w-44 truncate text-sm font-semibold text-navy">{display}</span>
          <span className="block text-xs text-muted">{roleLabel}</span>
        </span>
        <IconExpand aria-hidden className="size-4 text-muted" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className="z-50 min-w-56 rounded-lg border border-line-soft bg-surface p-1 shadow-raised">
          {email ? <DropdownMenu.Label className="truncate px-3 py-2 text-xs text-muted">{email}</DropdownMenu.Label> : null}
          <DropdownMenu.Item asChild className={ITEM}><Link href="/"><IconExternal aria-hidden className="size-4 text-navy" />View storefront</Link></DropdownMenu.Item>
          <DropdownMenu.Item asChild className={ITEM}><Link href="/admin/settings"><IconSettings aria-hidden className="size-4 text-navy" />Settings</Link></DropdownMenu.Item>
          {isOwner ? <DropdownMenu.Item asChild className={ITEM}><Link href="/admin/team"><IconRoles aria-hidden className="size-4 text-navy" />Team</Link></DropdownMenu.Item> : null}
          {signedIn ? (
            <>
              <DropdownMenu.Separator className="my-1 h-px bg-line-soft" />
              <DropdownMenu.Item className={ITEM} onSelect={() => form.current?.requestSubmit()}><IconSignOut aria-hidden className="size-4 text-navy" />Log out</DropdownMenu.Item>
            </>
          ) : null}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
      {signedIn ? <form ref={form} action={signOut} className="hidden" /> : null}
    </DropdownMenu.Root>
  );
}

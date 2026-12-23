"use client";
import Link from "next/link";
import { DropdownMenu } from "radix-ui";
import { IconAlerts, IconNext, IconSuccess } from "@/components/ui/icons";

export type AdminAlertItem = { id: string; count: number; label: string; href: string };

/** Bell with the team's waiting work (real counts only). A red dot shows while anything is waiting. */
export function AdminAlertsMenu({ items }: { items: AdminAlertItem[] }) {
  const waiting = items.filter((i) => i.count > 0);
  const total = waiting.reduce((s, i) => s + i.count, 0);
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger aria-label={total ? `Alerts: ${total} waiting` : "Alerts: nothing waiting"} className="relative flex size-11 shrink-0 items-center justify-center rounded-full text-navy hover:bg-surface data-[state=open]:bg-surface">
        <IconAlerts aria-hidden className="size-5" />
        {total ? <span aria-hidden className="absolute top-2 right-2.5 size-2.5 rounded-full bg-accent ring-2 ring-canvas-admin" /> : null}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className="z-50 w-80 max-w-[calc(100vw-1.5rem)] rounded-lg border border-line-soft bg-surface p-1 shadow-raised">
          <DropdownMenu.Label className="px-3 py-2 text-sm font-semibold text-navy">Needs attention</DropdownMenu.Label>
          {waiting.length ? waiting.map((i) => (
            <DropdownMenu.Item key={i.id} asChild className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-3 text-sm text-ink outline-none data-[highlighted]:bg-canvas-admin">
              <Link href={i.href}>
                <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold text-white tabular-nums">{i.count}</span>
                <span className="min-w-0 flex-1">{i.label}</span>
                <IconNext aria-hidden className="size-4 text-muted" />
              </Link>
            </DropdownMenu.Item>
          )) : (
            <p className="flex items-center gap-2 px-3 py-3 text-sm text-muted"><IconSuccess aria-hidden className="size-4 text-success" />Nothing waiting. You&apos;re all caught up.</p>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

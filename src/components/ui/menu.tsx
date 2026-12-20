"use client";
import * as React from "react";
import { DropdownMenu } from "radix-ui";
import { IconMore } from "./icons";
import { cn } from "@/lib/cn";

export type MenuItem = { label: string; onSelect: () => void; danger?: boolean; disabled?: boolean };

/** Contextual "More actions" (Ellipsis) menu for a record: keyboard and screen-reader friendly. */
export function RowMenu({ label, items, disabled }: { label: string; items: MenuItem[]; disabled?: boolean }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger disabled={disabled} aria-label={label} title="More actions"
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-muted hover:bg-canvas hover:text-navy disabled:opacity-50 data-[state=open]:bg-canvas data-[state=open]:text-navy">
        <IconMore aria-hidden className="size-5" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={4} className="z-50 min-w-48 rounded-lg border border-line bg-surface p-1 shadow-raised">
          {items.map((it) => (
            <DropdownMenu.Item key={it.label} disabled={it.disabled} onSelect={it.onSelect}
              className={cn("flex min-h-10 cursor-pointer items-center rounded-md px-3 text-sm outline-none select-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[highlighted]:bg-canvas", it.danger ? "text-danger" : "text-ink")}>
              {it.label}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

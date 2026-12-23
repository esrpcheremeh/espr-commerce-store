"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { DropdownMenu } from "radix-ui";
import { IconDate, IconExpand, IconSelected } from "@/components/ui/icons";
import { RANGE_DAYS, type RangeDays } from "../periods";

/** Date filter (Last 7/14/30/90 days). The choice lives in the URL (?range=), so it can be shared and survives refresh. */
export function DateRangeMenu({ value, onDark }: { value: RangeDays; onDark?: boolean }) {
  const path = usePathname();
  const params = useSearchParams();
  const hrefFor = (d: number) => { const q = new URLSearchParams(params.toString()); q.set("range", String(d)); return `${path}?${q.toString()}`; };
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger aria-label={`Date range: last ${value} days`}
        className={onDark
          ? "inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-3 text-sm font-semibold text-white hover:bg-white/20"
          : "inline-flex min-h-11 items-center gap-2 rounded-lg border border-line-soft bg-surface px-3 text-sm font-semibold text-navy shadow-card hover:border-royal/40"}>
        <IconDate aria-hidden className="size-4" />Last {value} days<IconExpand aria-hidden className="size-4" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="start" sideOffset={6} className="z-50 min-w-48 rounded-lg border border-line-soft bg-surface p-1 shadow-raised">
          {RANGE_DAYS.map((d) => (
            <DropdownMenu.Item key={d} asChild className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-md px-3 text-sm text-ink outline-none data-[highlighted]:bg-canvas-admin">
              <Link href={hrefFor(d)} scroll={false} aria-current={d === value ? "true" : undefined}>
                Last {d} days{d === value ? <IconSelected aria-hidden className="size-4 text-royal" /> : null}
              </Link>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

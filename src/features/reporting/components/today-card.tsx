import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IconNext, IconSuccess, IconWarning } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import type { TodayItem } from "../today";

const LEVEL = {
  urgent: { label: "Now", box: "bg-danger/10 text-danger" },
  soon: { label: "Soon", box: "bg-accent-50 text-accent-700" },
  check: { label: "Check", box: "bg-navy-50 text-navy" },
} as const;

/** "Today": what needs the team, most urgent first, each with the place to fix it (from store records). */
export function TodayCard({ items }: { items: TodayItem[] }) {
  return (
    <Card data-testid="today-card">
      <CardHeader>
        <div className="flex items-center gap-2"><IconWarning aria-hidden className="size-5 text-accent" strokeWidth={1.75} /><CardTitle>Today</CardTitle></div>
        <span className="text-xs text-muted">From your orders, stock, costs and reviews</span>
      </CardHeader>
      <CardContent>
        {items.length ? (
          <ol className="divide-y divide-line-soft">
            {items.map((i) => {
              const l = LEVEL[i.level];
              return (
                <li key={i.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 sm:flex-nowrap">
                  <span className={cn("w-14 shrink-0 rounded-full px-2 py-0.5 text-center text-[0.6875rem] font-bold", l.box)}>{l.label}</span>
                  <span className="min-w-0 flex-1 text-sm text-ink">{i.text}</span>
                  <Link href={i.href} className="inline-flex min-h-9 shrink-0 items-center gap-0.5 rounded-md border border-line-soft px-2.5 text-xs font-semibold text-royal hover:border-royal/40 hover:bg-canvas-admin">{i.action}<IconNext aria-hidden className="size-4" /></Link>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="flex items-center gap-2 py-2 text-sm text-success"><IconSuccess aria-hidden className="size-5 fill-success text-white" />All clear: nothing needs you right now.</p>
        )}
      </CardContent>
    </Card>
  );
}

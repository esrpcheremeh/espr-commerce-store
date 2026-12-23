import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IconGrowth, IconNext, IconSuggestions, IconSuccess, IconWarning } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import type { Insight } from "../insights";

const TONE = {
  good: { icon: IconGrowth, box: "bg-success-50 text-success" },
  watch: { icon: IconWarning, box: "bg-accent-50 text-accent" },
  info: { icon: IconSuccess, box: "bg-navy-50 text-navy" },
} as const;

/** Store insights: plain statements of database figures, each opening its records (rule-based, no AI). */
export function InsightsCard({ insights, stacked = false, className, hideFrom, hideClass }: { insights: Insight[]; stacked?: boolean; className?: string; hideFrom?: number; hideClass?: string }) {
  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center gap-2"><IconSuggestions aria-hidden className="size-5 text-accent" strokeWidth={1.75} /><CardTitle>Insights</CardTitle></div>
        <span className="text-xs text-muted">From your store&apos;s records</span>
      </CardHeader>
      <CardContent>
        {insights.length ? <ul className={cn("grid gap-2", !stacked && "md:grid-cols-2")}>
          {insights.map((i, n) => {
            const t = TONE[i.tone];
            return (
              <li key={i.id} className={hideFrom !== undefined && n >= hideFrom ? hideClass : undefined}>
                <Link href={i.href} className="flex h-full items-start gap-2.5 rounded-lg border border-line-soft px-2.5 py-2 hover:border-navy/30 hover:bg-canvas-admin">
                  <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-md", t.box)}><t.icon aria-hidden className="size-4" /></span>
                  <span className="line-clamp-2 min-w-0 flex-1 text-[0.8125rem] leading-snug text-ink" title={i.text}>{i.text}</span>
                  <IconNext aria-hidden className="mt-1 size-4 shrink-0 text-muted" />
                </Link>
              </li>
            );
          })}
        </ul> : <p className="py-4 text-center text-sm text-muted">Insights appear as your store records sales.</p>}
      </CardContent>
    </Card>
  );
}

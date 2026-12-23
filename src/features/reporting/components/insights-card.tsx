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
export function InsightsCard({ insights }: { insights: Insight[] }) {
  if (!insights.length) return null;
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2"><IconSuggestions aria-hidden className="size-5 text-accent" strokeWidth={1.75} /><CardTitle>Insights</CardTitle></div>
        <span className="text-xs text-muted">From your store&apos;s records</span>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-2 md:grid-cols-2">
          {insights.map((i) => {
            const t = TONE[i.tone];
            return (
              <li key={i.id}>
                <Link href={i.href} className="flex h-full items-start gap-3 rounded-lg border border-line-soft p-3 hover:border-navy/30 hover:bg-canvas-admin">
                  <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-md", t.box)}><t.icon aria-hidden className="size-4" /></span>
                  <span className="min-w-0 flex-1 text-sm text-ink">{i.text}</span>
                  <IconNext aria-hidden className="mt-1 size-4 shrink-0 text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

"use client";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IconReports } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { BarChart, type BarDatum } from "./bar-chart";

export type TrendSeries = { id: string; label: string; total: string; axis: "money" | "count"; data: BarDatum[] };

/** Sales trend with contextual tabs (one measure at a time: never two scales on one chart) and a summary row. */
/** Chart height follows the viewport (about 105–210px) so the dashboard fits one desktop screen. */
const CHART_HEIGHT = "clamp(6.5rem, calc(100dvh - 44.5rem), 13rem)";

export function TrendCard({ series, days, summary, className }: { series: TrendSeries[]; days: number; summary: { label: string; value: string }[]; className?: string }) {
  const [active, setActive] = useState(series[0]?.id ?? "");
  const s = series.find((x) => x.id === active) ?? series[0];
  if (!s) return null;
  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex min-w-0 items-start gap-2">
          <IconReports aria-hidden className="mt-0.5 size-5 shrink-0 text-royal" strokeWidth={1.75} />
          <div className="min-w-0">
            <CardTitle>Sales trend</CardTitle>
            <p className="text-xs text-muted" title={`${s.label} per day, last ${days} days, US Eastern business days`}>{s.label} · <span className="font-bold text-navy tabular-nums">{s.total}</span></p>
          </div>
        </div>
        <div role="tablist" aria-label="Measure" className="inline-flex rounded-lg border border-line-soft bg-canvas-admin p-0.5">
          {series.map((x) => (
            <button key={x.id} type="button" role="tab" aria-selected={x.id === s.id} onClick={() => setActive(x.id)}
              className={cn("min-h-8 rounded-md px-2.5 text-xs font-semibold", x.id === s.id ? "bg-surface text-navy shadow-card" : "text-muted hover:text-navy")}>
              {x.label}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        <div role="tabpanel" aria-label={s.label}>
          <BarChart title={`${s.label} per day, last ${days} days`} valueLabel={s.label} axis={s.axis} data={s.data} height={CHART_HEIGHT} />
        </div>
        <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 border-t border-line-soft pt-2 sm:grid-cols-4 [@media(min-width:1024px)_and_(max-height:999px)]:hidden">
          {summary.map((m) => (
            <div key={m.label} className="min-w-0"><dt className="truncate text-[0.6875rem] text-muted">{m.label}</dt><dd className="text-sm font-semibold text-navy tabular-nums [overflow-wrap:anywhere]">{m.value}</dd></div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

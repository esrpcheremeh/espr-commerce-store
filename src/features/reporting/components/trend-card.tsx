"use client";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IconReports } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { BarChart, type BarDatum } from "./bar-chart";

export type TrendSeries = { id: string; label: string; total: string; axis: "money" | "count"; data: BarDatum[] };

/** Sales trend with contextual tabs (one measure at a time: never two scales on one chart) and a summary row. */
export function TrendCard({ series, days, summary }: { series: TrendSeries[]; days: number; summary: { label: string; value: string }[] }) {
  const [active, setActive] = useState(series[0]?.id ?? "");
  const s = series.find((x) => x.id === active) ?? series[0];
  if (!s) return null;
  return (
    <Card>
      <CardHeader>
        <div className="flex min-w-0 items-start gap-2">
          <IconReports aria-hidden className="mt-0.5 size-5 shrink-0 text-royal" strokeWidth={1.75} />
          <div className="min-w-0">
            <CardTitle>Sales trend</CardTitle>
            <p className="text-xs text-muted">{s.label} per day, last {days} days (US Eastern business days)</p>
          </div>
        </div>
        <div role="tablist" aria-label="Measure" className="inline-flex rounded-lg border border-line-soft bg-canvas-admin p-0.5">
          {series.map((x) => (
            <button key={x.id} type="button" role="tab" aria-selected={x.id === s.id} onClick={() => setActive(x.id)}
              className={cn("min-h-9 rounded-md px-3 text-xs font-semibold", x.id === s.id ? "bg-surface text-navy shadow-card" : "text-muted hover:text-navy")}>
              {x.label}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        <p className="mb-3 text-2xl font-bold text-navy tabular-nums">{s.total}</p>
        <div role="tabpanel" aria-label={s.label}>
          <BarChart title={`${s.label} per day, last ${days} days`} valueLabel={s.label} axis={s.axis} data={s.data} height={190} />
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line-soft pt-4 sm:grid-cols-4">
          {summary.map((m) => (
            <div key={m.label} className="min-w-0"><dt className="text-xs text-muted">{m.label}</dt><dd className="mt-0.5 font-semibold text-navy tabular-nums [overflow-wrap:anywhere]">{m.value}</dd></div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

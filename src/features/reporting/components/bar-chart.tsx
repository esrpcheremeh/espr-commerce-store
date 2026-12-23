"use client";
import { useId, useState } from "react";
import Link from "next/link";
import { CURRENCY, LOCALE } from "@/config/locale";

export type BarDatum = { key: string; label: string; value: number; display: string; href?: string };

/**
 * Single-series bar chart (dataviz method): navy marks, recessive dashed grid, one value axis with
 * labelled ticks, dates along the bottom, 4px rounded data ends on the baseline, 2px gaps, per-bar
 * hover/focus tooltip and a screen-reader table. Labels are HTML (never stretched with the plot).
 * `axis` formats the tick labels: whole dollars or plain counts. A bar with `href` opens its records.
 */
export function BarChart({ data, title, valueLabel, height = 200, axis = "money" }: { data: BarDatum[]; title: string; valueLabel: string; height?: number | string; axis?: "money" | "count" }) {
  const id = useId();
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 0);
  const ticks = niceTicks(max, axis === "count");
  const top = ticks[ticks.length - 1] ?? 1;
  const n = Math.max(data.length, 1);
  const fmt = axis === "money"
    ? new Intl.NumberFormat(LOCALE, { style: "currency", currency: CURRENCY, maximumFractionDigits: 0 })
    : new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
  const labelEvery = Math.max(1, Math.ceil(n / 5));
  const a = active !== null ? data[active] : undefined;
  return (
    <figure className="relative">
      <figcaption className="sr-only">{title}</figcaption>
      <div className="flex gap-2">
        {/* Value axis */}
        <div aria-hidden className="relative w-12 shrink-0 text-right text-[0.6875rem] text-muted tabular-nums" style={{ height }}>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: `${(1 - t / top) * 100}%` }}>{fmt.format(t)}</span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1" style={{ height }} onMouseLeave={() => setActive(null)}>
          {ticks.map((t) => (
            <div key={t} aria-hidden className={t === 0 ? "absolute inset-x-0 border-t border-line" : "absolute inset-x-0 border-t border-dashed border-line-soft"} style={{ top: `${(1 - t / top) * 100}%` }} />
          ))}
          <svg viewBox={`0 0 ${n * 10} 100`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" role="img" aria-labelledby={`${id}-t`}>
            <title id={`${id}-t`}>{title}</title>
            {data.map((d, i) => {
              const h = (d.value / top) * 100;
              return h > 0 ? <rect key={d.key} x={i * 10 + 1.5} y={100 - h} width={7} height={h} rx={0.8} fill={active === i ? "var(--color-navy-700)" : "var(--color-royal)"} /> : null;
            })}
          </svg>
          {/* Hit targets: wider than the bars, keyboard focusable, link to the records when available. */}
          <div className="absolute inset-0 flex">
            {data.map((d, i) => {
              const props = { onMouseEnter: () => setActive(i), onFocus: () => setActive(i), onBlur: () => setActive(null), "aria-label": `${d.label}: ${d.display}`, className: "h-full flex-1 outline-none focus-visible:bg-navy/5" };
              return d.href ? <Link key={d.key} href={d.href} {...props} /> : <span key={d.key} tabIndex={0} {...props} />;
            })}
          </div>
          {a ? (
            <div role="status" className="pointer-events-none absolute -top-2 right-0 rounded-md border border-line-soft bg-surface px-3 py-1.5 text-xs shadow-raised">
              <span className="font-semibold text-navy">{a.label}</span> · {valueLabel}: <span className="font-semibold text-ink">{a.display}</span>
            </div>
          ) : null}
          {max === 0 ? <p className="absolute inset-0 flex items-center justify-center text-sm text-muted">No sales recorded in this period</p> : null}
        </div>
      </div>
      {/* Dates: centred under their bars, never truncated */}
      <div aria-hidden className="relative mt-1.5 ml-14 h-4 text-[0.6875rem] text-muted">
        {data.map((d, i) => (i % labelEvery === 0 ? (
          <span key={d.key} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${((i + 0.5) / n) * 100}%` }}>{d.label}</span>
        ) : null))}
      </div>
      {/* sr-only on a wrapper: a <table> ignores the 1px width and can widen the page. */}
      <div className="sr-only">
        <table>
          <caption>{title}</caption>
          <thead><tr><th scope="col">Date</th><th scope="col">{valueLabel}</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.key}><td>{d.label}</td><td>{d.display}</td></tr>)}</tbody>
        </table>
      </div>
    </figure>
  );
}

/** 0 and up to 7 evenly spaced round ticks covering `max`. */
export function niceTicks(max: number, integer = false): number[] {
  if (max <= 0) return [0, 1];
  const rough = max / 6;
  const p = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(integer ? 1 : 0, ([1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= rough) ?? 10 * p));
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => Math.round(i * step * 100) / 100);
}

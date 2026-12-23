"use client";
import { useId, useState } from "react";
import type { DonutSlice } from "../chart-data";

/**
 * Share of a total (dataviz method): up to four categories in a fixed, validated order (royal blue,
 * red, violet, teal; validate_palette.js passes all checks in light mode) and the rest folded into a
 * grey "Other". 2px surface gaps between segments, a legend that always names each slice with its
 * share and value (identity never by colour alone), hover/focus highlight, and each value read out to screen readers.
 */
const COLORS = ["var(--color-chart-1)", "var(--color-chart-2)", "var(--color-chart-3)", "var(--color-chart-4)"];
const OTHER = "var(--color-chart-other)";

export function DonutChart({ slices, title, centerLabel, centerValue }: { slices: DonutSlice[]; title: string; centerLabel: string; centerValue: string }) {
  const id = useId();
  const [active, setActive] = useState<string | null>(null);
  const total = slices.reduce((s, x) => s + x.value, 0);
  const r = 40, c = 2 * Math.PI * r;
  let offset = 0;
  const color = (i: number, key: string) => (key === "other" ? OTHER : COLORS[i] ?? OTHER);
  const pct = (v: number) => (total ? Math.round((v / total) * 100) : 0);
  return (
    <figure className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <figcaption className="sr-only">{title}</figcaption>
      <div className="relative size-36 shrink-0">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-labelledby={`${id}-t`}>
          <title id={`${id}-t`}>{title}</title>
          <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-line-soft)" strokeWidth="12" />
          {total > 0 ? slices.map((s, i) => {
            const len = (s.value / total) * c;
            const gap = slices.length > 1 ? Math.min(1.2, len / 2) : 0;
            const el = (
              <circle key={s.key} cx="50" cy="50" r={r} fill="none" stroke={color(i, s.key)} strokeWidth={active === s.key ? 14 : 12}
                strokeDasharray={`${Math.max(len - gap, 0.01)} ${c}`} strokeDashoffset={-offset} />
            );
            offset += len;
            return el;
          }) : null}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-sm font-bold text-navy tabular-nums">{centerValue}</span>
          <span className="text-[0.6875rem] text-muted">{centerLabel}</span>
        </div>
      </div>
      <ul className="w-full min-w-0 space-y-1.5 text-sm" onMouseLeave={() => setActive(null)}>
        {slices.map((s, i) => (
          <li key={s.key} tabIndex={0} onMouseEnter={() => setActive(s.key)} onFocus={() => setActive(s.key)} onBlur={() => setActive(null)}
            className="flex items-center gap-2 rounded-md px-1 py-0.5 outline-none focus-visible:bg-canvas-admin">
            <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: color(i, s.key) }} />
            <span className="min-w-0 flex-1 truncate text-ink" title={s.label}>{s.label}</span>
            <span className="shrink-0 font-semibold text-navy tabular-nums">{pct(s.value)}%</span>
            <span className="sr-only">, {s.display}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

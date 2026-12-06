"use client";
import { useId, useState } from "react";

export type BarDatum = { key: string; label: string; value: number; display: string };

/**
 * Single-series bar chart (navy marks, recessive grid, one axis), per the dataviz method:
 * 4px rounded data ends on the baseline, 2px gaps, per-bar hover/focus tooltip, sr table alternative.
 */
export function BarChart({ data, title, valueLabel, height = 180 }: { data: BarDatum[]; title: string; valueLabel: string; height?: number }) {
  const id = useId();
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 0);
  const top = max > 0 ? niceCeil(max) : 1;
  const w = 600, padL = 8, padB = 22, padT = 8;
  const innerH = height - padB - padT;
  const slot = (w - padL) / Math.max(data.length, 1);
  const barW = Math.max(slot - 2, 2);
  const allZero = max === 0;
  const a = active !== null ? data[active] : undefined;
  return (
    <figure className="relative">
      <figcaption className="sr-only">{title}</figcaption>
      <svg viewBox={`0 0 ${w} ${height}`} className="h-auto w-full" role="img" aria-labelledby={`${id}-t`} preserveAspectRatio="none" onMouseLeave={() => setActive(null)}>
        <title id={`${id}-t`}>{title}</title>
        {[0.5, 1].map((f) => (
          <line key={f} x1={padL} x2={w} y1={padT + innerH * (1 - f)} y2={padT + innerH * (1 - f)} stroke="var(--color-line)" strokeDasharray="3 3" />
        ))}
        <line x1={padL} x2={w} y1={padT + innerH} y2={padT + innerH} stroke="var(--color-line)" />
        {data.map((d, i) => {
          const h = (d.value / top) * innerH;
          const x = padL + i * slot + 1;
          const y = padT + innerH - h;
          return (
            <g key={d.key} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)} tabIndex={0} aria-label={`${d.label}: ${d.display}`} className="outline-none">
              <rect x={x - 1} y={padT} width={slot} height={innerH} fill="transparent" />
              {h > 0 ? <path d={roundedTop(x, y, barW, h, Math.min(4, barW / 2, h))} fill={active === i ? "var(--color-navy-700)" : "var(--color-navy)"} /> : null}
              {(i === 0 || i === data.length - 1 || i === Math.floor(data.length / 2)) ? (
                <text x={x + barW / 2} y={height - 6} textAnchor="middle" fontSize="11" fill="var(--color-muted)">{d.label}</text>
              ) : null}
            </g>
          );
        })}
      </svg>
      {a ? (
        <div role="status" className="pointer-events-none absolute top-0 right-0 rounded-md border border-line bg-surface px-3 py-1.5 text-xs shadow-raised">
          <span className="font-semibold text-navy">{a.label}</span> · {valueLabel}: <span className="font-semibold text-ink">{a.display}</span>
        </div>
      ) : null}
      {allZero ? <p className="absolute inset-0 flex items-center justify-center text-sm text-muted">No sales recorded in this period</p> : null}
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

function niceCeil(v: number): number {
  const p = 10 ** Math.floor(Math.log10(v));
  return Math.ceil(v / p) * p;
}

function roundedTop(x: number, y: number, w: number, h: number, r: number): string {
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}

import Link from "next/link";

export type ShareRow = { key: string; label: string; value: number; display: string; detail?: string; href?: string };

/** Ranked list with a thin share bar per row (one hue, labelled values; the bar never stands alone). */
export function ShareList({ rows, label, empty }: { rows: ShareRow[]; label: string; empty: string }) {
  const max = Math.max(...rows.map((r) => r.value), 0);
  if (!rows.length) return <p className="py-6 text-center text-sm text-muted">{empty}</p>;
  return (
    <ol aria-label={label} className="space-y-2.5">
      {rows.map((r) => {
        const body = (
          <>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-medium text-ink" title={r.label}>{r.label}</span>
              <span className="shrink-0 font-semibold text-navy tabular-nums">{r.display}</span>
            </div>
            <div aria-hidden className="mt-1 h-1.5 overflow-hidden rounded-full bg-canvas-admin">
              <div className="h-full rounded-full bg-royal" style={{ width: `${max ? Math.max((r.value / max) * 100, 2) : 0}%` }} />
            </div>
            {r.detail ? <p className="mt-0.5 text-xs text-muted">{r.detail}</p> : null}
          </>
        );
        return <li key={r.key}>{r.href ? <Link href={r.href} className="block rounded-md hover:bg-canvas-admin">{body}</Link> : body}</li>;
      })}
    </ol>
  );
}

export function AdminPageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-navy">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

/** Bounded horizontal scrolling for wide tables (never whole-page overflow). */
export function TableFrame({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="relative overflow-x-auto rounded-xl border border-line-soft bg-surface shadow-card" role="region" aria-label={label} tabIndex={0}>
      <table className="w-full min-w-[40rem] text-left text-sm [&_td]:px-4 [&_td]:py-3 [&_th]:px-4 [&_th]:py-3 [&_th]:text-xs [&_th]:font-semibold [&_th]:tracking-wide [&_th]:text-muted [&_th]:uppercase [&_thead]:border-b [&_thead]:border-line-soft [&_thead]:bg-canvas-admin [&_tbody_tr]:border-b [&_tbody_tr]:border-line-soft [&_tbody_tr:last-child]:border-0">
        {children}
      </table>
    </div>
  );
}

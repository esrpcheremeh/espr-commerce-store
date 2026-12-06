/**
 * Marks policy wording the owner has not approved yet. On preview deployments it is highlighted
 * with a "Needs approval" tag for review; in production it renders as plain text.
 * Track open items in docs/handoffs/STATUS.md.
 */
const SHOW = process.env.VERCEL_ENV !== "production";

export function Pending({ children, note }: { children: React.ReactNode; note?: string }) {
  if (!SHOW) return <>{children}</>;
  return (
    <mark data-pending-approval title={note ? `Needs owner approval: ${note}` : "Needs owner approval"} className="rounded bg-warning-50 px-0.5 text-ink ring-1 ring-warning/40">
      {children}
      <span className="ml-1 rounded bg-warning px-1 text-[0.625rem] font-semibold tracking-wide text-white uppercase align-middle">Needs approval</span>
    </mark>
  );
}

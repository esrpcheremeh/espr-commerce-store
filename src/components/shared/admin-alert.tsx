import Link from "next/link";
import { IconNext, IconWarning } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

/**
 * Compact admin alert (owner 2026-12-23): white card with a thin red left accent, warning icon, short
 * title and reason, and one compact red action. Replaces large coloured warning banners in the admin.
 */
export function AdminAlert({ title, children, action, className }: { title: string; children?: React.ReactNode; action?: { label: string; href: string }; className?: string }) {
  return (
    <div role="status" className={cn("flex items-center gap-3 rounded-xl border border-line-soft border-l-[3px] border-l-accent bg-surface py-3 pr-3 pl-4 shadow-card", className)}>
      <IconWarning aria-hidden className="size-5 shrink-0 text-accent" strokeWidth={1.75} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-navy">{title}</p>
        {children ? <div className="hidden text-xs text-muted sm:block">{children}</div> : null}
      </div>
      {action ? (
        <Link href={action.href} className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg bg-accent px-2.5 text-xs font-semibold whitespace-nowrap text-white hover:bg-accent-600 sm:px-3 sm:text-sm">
          {action.label}<IconNext aria-hidden className="size-4" />
        </Link>
      ) : null}
    </div>
  );
}

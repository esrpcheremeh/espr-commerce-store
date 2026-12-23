import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { IconGrowth, IconSuccess } from "@/components/ui/icons";
import { growthLabel } from "../periods";
import { cn } from "@/lib/cn";

export type StatTone = "default" | "feature" | "alert" | "good";

/**
 * Key figure card (admin visual language, owner 2026-12-23): white card, soft border, light-blue icon
 * square, navy figure. `growth` is the change against the previous period, shown only when the database
 * has a previous figure to compare with (null hides it). `feature` is the navy lead card; `alert` marks
 * work to do in restrained red; `good` shows a green check for an all-clear. No yellow, no gradients.
 */
export function StatTile({ label, value, hint, icon: Icon, href, tone = "default", growth, comparison }: {
  label: string; value: string; hint?: string; icon: LucideIcon; href?: string; tone?: StatTone; growth?: number | null; comparison?: string;
}) {
  const feature = tone === "feature";
  const body = (
    <>
      <div className="flex items-center gap-2.5">
        <span aria-hidden className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg sm:size-10",
          feature ? "bg-white/12 text-white" : tone === "alert" ? "bg-accent-50 text-accent" : tone === "good" ? "bg-success-50 text-success" : "bg-navy-50 text-royal")}>
          <Icon className="size-5" strokeWidth={1.75} />
        </span>
        <p className={cn("min-w-0 text-[0.8125rem] leading-tight font-semibold sm:text-sm", feature ? "text-white/85" : "text-ink")}>{label}</p>
      </div>
      <p className={cn("mt-2 text-xl leading-tight font-bold tabular-nums [overflow-wrap:anywhere] sm:text-2xl", feature ? "text-white" : tone === "alert" ? "text-accent" : "text-navy")}>{value}</p>
      {growth !== undefined || hint ? (
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          {growth !== undefined && growth !== null ? (
            <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold tabular-nums",
              growth >= 0 ? (feature ? "bg-white text-success" : "bg-success-50 text-success") : (feature ? "bg-white text-accent-700" : "bg-accent-50 text-accent-700"))}>
              <IconGrowth aria-hidden className={cn("size-3.5", growth < 0 && "-scale-y-100")} />{growthLabel(growth)}
            </span>
          ) : null}
          {growth !== undefined && growth !== null && comparison ? <span className={feature ? "text-white/80" : "text-muted"}>{comparison}</span> : null}
          {growth === null && comparison ? <span className={feature ? "text-white/80" : "text-muted"}>No earlier sales to compare</span> : null}
          {hint ? (
            <span className={cn("inline-flex items-center gap-1", feature ? "text-white/80" : tone === "good" ? "font-medium text-success" : tone === "alert" ? "font-medium text-accent-700" : "text-muted")}>
              {tone === "good" ? <IconSuccess aria-hidden className="size-3.5" /> : null}{hint}
            </span>
          ) : null}
        </div>
      ) : null}
    </>
  );
  const cls = cn("block min-w-0 rounded-xl border p-3.5 shadow-card sm:p-4 transition-colors", feature ? "border-navy bg-navy" : "border-line-soft bg-surface");
  return href ? <Link href={href} className={cn(cls, feature ? "hover:bg-navy-700" : "hover:border-royal/40")}>{body}</Link> : <div className={cls}>{body}</div>;
}

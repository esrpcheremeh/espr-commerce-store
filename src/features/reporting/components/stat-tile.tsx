import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { IconGrowth, IconSuccess } from "@/components/ui/icons";
import { growthLabel } from "../periods";
import { cn } from "@/lib/cn";

export type StatTone = "default" | "feature" | "alert" | "good";

/**
 * Key figure card (admin visual language, owner 2026-12-23; compact sizing 2026-12-23: about 85–100px
 * tall). Icon square beside the label and figure; growth chip and comparison on one line below.
 * `growth` is shown only when the database has a previous figure (null says so instead). `feature` is
 * the navy lead card, `alert` marks work to do in restrained red, `good` is an all-clear in green.
 */
export function StatTile({ label, title, value, hint, icon: Icon, href, tone = "default", growth, comparison }: {
  label: string; title?: string; value: string; hint?: string; icon: LucideIcon; href?: string; tone?: StatTone; growth?: number | null; comparison?: string;
}) {
  const feature = tone === "feature";
  const muted = feature ? "text-white/80" : "text-muted";
  const body = (
    <>
      <div className="flex items-start gap-2">
        <span aria-hidden className={cn("hidden size-8 shrink-0 items-center justify-center rounded-lg @[9.5rem]:flex @[12rem]:size-9",
          feature ? "bg-white/12 text-white" : tone === "alert" ? "bg-accent-50 text-accent" : tone === "good" ? "bg-success-50 text-success" : "bg-navy-50 text-royal")}>
          <Icon className="size-[1.125rem]" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <p className={cn("truncate text-xs leading-4 font-semibold", feature ? "text-white/85" : "text-ink")} title={title ?? label}>{label}{title ? <span className="sr-only"> ({title})</span> : null}</p>
          <p className={cn("text-base leading-tight font-bold break-words tabular-nums @[10.5rem]:text-lg @[10.5rem]:leading-7 @[12.5rem]:text-xl", feature ? "text-white" : tone === "alert" ? "text-accent" : "text-navy")}>{value}</p>
        </div>
      </div>
      {growth !== undefined || hint ? (
        <div className="mt-1.5 flex min-w-0 items-center gap-1.5 text-xs">
          {growth !== undefined && growth !== null ? (
            <span className={cn("inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-px font-bold tabular-nums",
              growth >= 0 ? (feature ? "bg-white text-success" : "bg-success-50 text-success") : (feature ? "bg-white text-accent-700" : "bg-accent-50 text-accent-700"))}>
              <IconGrowth aria-hidden className={cn("size-3", growth < 0 && "-scale-y-100")} />{growthLabel(growth)}{comparison ? <span className="sr-only"> {comparison}</span> : null}
            </span>
          ) : null}
          {growth !== undefined && growth !== null && comparison ? <span className={cn("hidden truncate @[13rem]:inline", muted)}>{comparison}</span> : null}
          {growth === null && comparison ? <span className={cn("truncate", muted)} title="No earlier sales to compare">No earlier sales</span> : null}
          {hint ? (
            <span className={cn("inline-flex min-w-0 items-center gap-1 truncate", feature ? "text-white/80" : tone === "good" ? "font-medium text-success" : tone === "alert" ? "font-medium text-accent-700" : "text-muted")}>
              {tone === "good" ? <IconSuccess aria-hidden className="size-3.5 shrink-0" /> : null}<span className="truncate">{hint}</span>
            </span>
          ) : null}
        </div>
      ) : null}
    </>
  );
  const cls = cn("@container block min-w-0 rounded-xl border p-3 shadow-card transition-colors", feature ? "border-navy bg-navy" : "border-line-soft bg-surface");
  return href ? <Link href={href} className={cn(cls, feature ? "hover:bg-navy-700" : "hover:border-royal/40")}>{body}</Link> : <div className={cls}>{body}</div>;
}

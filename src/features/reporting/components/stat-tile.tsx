import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export function StatTile({ label, value, hint, icon: Icon, href, tone = "default" }: { label: string; value: string; hint?: string; icon: LucideIcon; href?: string; tone?: "default" | "attention" }) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted">{label}</p>
        <Icon aria-hidden className={cn("size-4", tone === "attention" ? "text-warning" : "text-navy/60")} />
      </div>
      <p className="mt-2 text-xl font-bold text-navy tabular-nums [overflow-wrap:anywhere] sm:text-2xl">{value}</p>
      {hint ? <p className={cn("mt-1 text-xs", tone === "attention" ? "font-medium text-warning" : "text-muted")}>{hint}</p> : null}
    </>
  );
  const cls = cn("block rounded-lg border bg-surface p-4 shadow-card", tone === "attention" ? "border-warning/40" : "border-line");
  return href ? <Link href={href} className={cn(cls, "hover:border-navy/40")}>{body}</Link> : <div className={cls}>{body}</div>;
}

import * as React from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";

const tones = {
  info: { cls: "border-navy/15 bg-navy-50 text-navy", Icon: Info },
  success: { cls: "border-success/20 bg-success-50 text-success", Icon: CheckCircle2 },
  warning: { cls: "border-warning/25 bg-warning-50 text-warning", Icon: AlertTriangle },
  danger: { cls: "border-danger/20 bg-danger-50 text-danger", Icon: XCircle },
} as const;

/** Inline status message with icon + text (never colour alone). */
export function Notice({
  tone = "info",
  title,
  children,
  className,
  role,
}: {
  tone?: keyof typeof tones;
  title?: string;
  children?: React.ReactNode;
  className?: string;
  role?: "status" | "alert";
}) {
  const { cls, Icon } = tones[tone];
  return (
    <div role={role} className={cn("flex gap-3 rounded-md border p-3 text-sm", cls, className)}>
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className="text-ink/90">{children}</div> : null}
      </div>
    </div>
  );
}

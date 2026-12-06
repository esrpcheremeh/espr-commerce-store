import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

export const badgeVariants = cva("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold [&_svg]:size-3.5", {
  variants: {
    tone: {
      neutral: "bg-canvas text-muted ring-1 ring-line",
      navy: "bg-navy-50 text-navy",
      success: "bg-success-50 text-success",
      warning: "bg-warning-50 text-warning",
      danger: "bg-danger-50 text-danger",
      sample: "bg-orange-50 text-navy ring-1 ring-orange/40",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({ className, tone, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

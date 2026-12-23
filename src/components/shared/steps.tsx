import type { ComponentType, ReactNode } from "react";
import Link from "next/link";
import { IconBack, IconLoading, IconNext, IconSelected } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

/**
 * Progress for multi-step workflows (checkout and any other step-by-step flow): numbered circles,
 * done steps ticked in navy, the current step in the accent colour. Compact on phones (labels
 * stay visible, small).
 */
export function StepProgress({ steps, current, className, label = "Checkout progress", onSelect, reachable = 0, icons, numbered = false }: {
  steps: readonly string[]; current: number; className?: string; label?: string;
  /** Optional icon per step, shown in circles not yet done (done steps show a tick). */
  icons?: readonly ComponentType<{ className?: string; "aria-hidden"?: boolean }>[];
  /** Prefix labels with their number ("1. Product details") when the circles show icons. */
  numbered?: boolean;
  /** Makes steps up to `reachable` buttons (editors where any finished step can be reopened). */
  onSelect?: (step: number) => void; reachable?: number;
}) {
  return (
    <nav aria-label={label} className={className}>
      <ol className="flex items-start">
        {steps.map((name, i) => {
          const n = i + 1;
          const done = n < current;
          const active = n === current;
          return (
            <li key={name} className="relative flex flex-1 flex-col items-center gap-1 text-center" aria-current={active ? "step" : undefined}>
              {i > 0 ? <span aria-hidden className={cn("absolute top-3.5 right-1/2 -left-1/2 h-0.5 md:top-4", icons && "md:top-5", n <= current ? "bg-navy" : "bg-line")} /> : null}
              {(() => {
                const body = (
                  <>
                    <span className={cn(
                      "relative z-[1] flex size-7 items-center justify-center rounded-full border-2 text-xs font-bold md:size-8 md:text-sm", icons && "md:size-10",
                      done ? "border-navy bg-navy text-white" : active ? "border-accent bg-accent text-white" : "border-line bg-surface text-muted",
                    )}>
                      {done ? <IconSelected aria-hidden className="size-4" strokeWidth={3} /> : icons?.[i] ? (() => { const I = icons[i]!; return <I aria-hidden className="size-4 md:size-[1.1rem]" />; })() : n}
                    </span>
                    <span className={cn("text-[11px] leading-tight md:text-sm", active ? "font-semibold text-ink" : done ? "text-navy" : "text-muted")}>
                      {numbered ? <span className="hidden sm:inline">{n}. </span> : null}{name}<span className="sr-only">{done ? " (done)" : active ? " (current step)" : ""}</span>
                    </span>
                  </>
                );
                return onSelect && n <= reachable && !active ? (
                  <button type="button" onClick={() => onSelect(n)} className="flex min-h-11 flex-col items-center gap-1 rounded-md hover:underline">{body}</button>
                ) : body;
              })()}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

type BackProps = { backLabel?: string } & ({ backHref: string; onBack?: never } | { onBack: () => void; backHref?: never } | { backHref?: never; onBack?: never });

/**
 * Back / Next controls with ChevronLeft and ChevronRight (the standard for every multi-step flow):
 * Back is outlined, Next is the primary button and fills the remaining width.
 */
export function StepNav({ nextLabel, onNext, nextType = "button", busy, disabled, className, nextTestId, ...back }: {
  nextLabel: ReactNode; onNext?: () => void; nextType?: "button" | "submit"; busy?: boolean; disabled?: boolean; className?: string; nextTestId?: string;
} & BackProps) {
  const backLabel = back.backLabel ?? "Back";
  return (
    <div className={cn("flex items-stretch gap-3", className)}>
      {back.backHref ? (
        <Button asChild variant="outline" size="lg" className="shrink-0 px-4">
          <Link href={back.backHref}><IconBack aria-hidden /> {backLabel}</Link>
        </Button>
      ) : back.onBack ? (
        <Button type="button" variant="outline" size="lg" className="shrink-0 px-4" onClick={back.onBack} disabled={busy}>
          <IconBack aria-hidden /> {backLabel}
        </Button>
      ) : null}
      <Button type={nextType} size="lg" className="min-w-0 flex-1" onClick={onNext} disabled={busy || disabled} data-testid={nextTestId}>
        {busy ? <IconLoading aria-hidden className="animate-spin" /> : null}
        <span className="truncate">{nextLabel}</span>
        {busy ? null : <IconNext aria-hidden />}
      </Button>
    </div>
  );
}

export const CHECKOUT_STEPS = ["Contact", "Delivery", "Payment", "Review"] as const;

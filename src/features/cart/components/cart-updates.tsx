"use client";
import { IconClose } from "@/components/ui/icons";
import { Notice } from "@/components/ui/notice";
import { formatMoney } from "@/lib/money/format";
import { cn } from "@/lib/cn";
import type { CartUpdate } from "../cart-model";

function describe(u: CartUpdate): string {
  if (u.kind === "price") return `${u.productName} is now ${formatMoney(u.toPesewas)} (was ${formatMoney(u.fromPesewas)}).`;
  return u.reason === "sold-out" ? `${u.productName} sold out and was removed.` : `${u.productName} is no longer sold and was removed.`;
}

/** Tells the customer what the store changed in their cart automatically. Nothing to do. */
export function CartUpdates({ updates, onDismiss, className }: { updates: CartUpdate[]; onDismiss: () => void; className?: string }) {
  if (!updates.length) return null;
  return (
    <div className={cn("relative", className)}>
      <Notice tone="info" role="status" title="Your cart was updated">
        <ul className="pr-8">{updates.map((u, i) => <li key={i}>{describe(u)}</li>)}</ul>
      </Notice>
      <button type="button" onClick={onDismiss} aria-label="Dismiss" className="absolute top-1 right-1 inline-flex size-11 items-center justify-center rounded-md text-navy hover:bg-navy/5">
        <IconClose aria-hidden className="size-4" />
      </button>
    </div>
  );
}

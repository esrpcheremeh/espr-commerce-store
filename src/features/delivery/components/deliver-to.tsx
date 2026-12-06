"use client";
import { useState } from "react";
import { Check, ChevronDown, MapPin } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { GHANA_CITIES } from "@/config/locale";
import { cn } from "@/lib/cn";
import { useDeliveryCity } from "../use-delivery-city";

/** "Deliver to" picker. `bar` = full-width mobile row; `compact` = two-line desktop header item. */
export function DeliverTo({ variant, className }: { variant: "bar" | "compact"; className?: string }) {
  const { city, setCity } = useDeliveryCity();
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label={`Deliver to ${city}, Ghana. Change delivery city`}
        className={cn(
          variant === "bar"
            ? "flex h-11 w-full items-center gap-2 rounded-lg bg-canvas px-3 text-left text-sm text-ink hover:bg-navy-50"
            : "flex h-12 items-center gap-2 rounded-md px-2 text-left text-navy hover:bg-navy-50",
          className,
        )}
      >
        <MapPin aria-hidden className="size-5 shrink-0 text-navy" />
        {variant === "bar" ? (
          <span className="min-w-0 flex-1 truncate">Deliver to <strong className="font-semibold text-navy">{city}, Ghana</strong></span>
        ) : (
          <span className="leading-tight">
            <span className="block text-xs text-muted">Deliver to</span>
            <span className="block text-sm font-semibold whitespace-nowrap">{city}, Ghana</span>
          </span>
        )}
        <ChevronDown aria-hidden className="size-4 shrink-0 text-navy" />
      </SheetTrigger>
      <SheetContent title="Choose your delivery city" side="right" description="Delivery fees and times are confirmed at checkout.">
        <p className="px-4 pt-3 text-sm text-muted">Delivery fees and times are confirmed at checkout.</p>
        <ul className="py-2">
          {GHANA_CITIES.map((c) => (
            <li key={c}>
              <button
                type="button"
                onClick={() => { setCity(c); setOpen(false); }}
                aria-current={c === city ? "true" : undefined}
                className="flex min-h-12 w-full items-center justify-between px-4 text-left text-sm font-medium text-navy hover:bg-canvas"
              >
                {c}
                {c === city ? <Check aria-hidden className="size-4 text-orange-600" /> : null}
              </button>
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}

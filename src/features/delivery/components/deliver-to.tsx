"use client";
import { useState } from "react";
import { Check, ChevronDown, MapPin } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { GHANA_PLACES } from "@/config/ghana-places";
import { GHANA_CITIES } from "@/config/locale";
import { cn } from "@/lib/cn";
import { shortLocation } from "../location";
import { useDeliveryLocation } from "../use-delivery-location";
import { LocationSearch } from "./location-search";

const POPULAR = GHANA_CITIES.map((c) => GHANA_PLACES.find((p) => p.place === c)).filter((p) => !!p);

/** "Deliver to" picker. `bar` = full-width mobile row; `compact` = two-line desktop header item. The choice carries into checkout. */
export function DeliverTo({ variant, className }: { variant: "bar" | "compact"; className?: string }) {
  const { location, setLocation } = useDeliveryLocation();
  const [open, setOpen] = useState(false);
  const label = shortLocation(location);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label={`Deliver to ${label}. Change delivery location`}
        className={cn(
          variant === "bar"
            ? "flex h-11 w-full items-center gap-2 rounded-lg bg-canvas px-3 text-left text-sm text-ink hover:bg-navy-50"
            : "flex h-12 max-w-56 items-center gap-2 rounded-md px-2 text-left text-navy hover:bg-navy-50",
          className,
        )}
      >
        <MapPin aria-hidden className="size-5 shrink-0 text-navy" />
        {variant === "bar" ? (
          <span className="min-w-0 flex-1 truncate">Deliver to <strong className="font-semibold text-navy">{label}</strong></span>
        ) : (
          <span className="min-w-0 leading-tight">
            <span className="block text-xs text-muted">Deliver to</span>
            <span className="block truncate text-sm font-semibold">{label}</span>
          </span>
        )}
        <ChevronDown aria-hidden className="size-4 shrink-0 text-navy" />
      </SheetTrigger>
      <SheetContent title="Where should we deliver?" side="right" description="Your choice is used at checkout.">
        <div className="space-y-4 px-4 pt-3">
          <p className="text-sm text-muted">We use this at checkout and to show delivery fees and times.</p>
          <LocationSearch autoFocus onSelect={(l) => { setLocation(l); setOpen(false); }} />
        </div>
        <h3 className="px-4 pt-4 pb-1 text-xs font-semibold tracking-wide text-muted uppercase">Popular cities</h3>
        <ul className="pb-2">
          {POPULAR.map((p) => {
            const current = location.place === p.place && location.city === p.city;
            return (
              <li key={p.place}>
                <button
                  type="button"
                  onClick={() => { setLocation({ place: p.place, city: p.city, region: p.region }); setOpen(false); }}
                  aria-current={current ? "true" : undefined}
                  className="flex min-h-12 w-full items-center justify-between px-4 text-left text-sm font-medium text-navy hover:bg-canvas"
                >
                  <span>{p.place} <span className="font-normal text-muted">· {p.region}</span></span>
                  {current ? <Check aria-hidden className="size-4 text-orange-600" /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      </SheetContent>
    </Sheet>
  );
}

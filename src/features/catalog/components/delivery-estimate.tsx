"use client";
import { useState } from "react";
import { MapPin, Truck } from "lucide-react";
import { formatMoney } from "@/lib/money/format";
import { useDeliveryLocation } from "@/features/delivery/use-delivery-location";
import { quoteFor, shortLocation } from "@/features/delivery/location";
import { LocationSearch } from "@/features/delivery/components/location-search";

/**
 * Delivery fee and time for the customer's area, from the same distance pricing checkout and the
 * database use. Nothing is promised until the customer names a place; the place is remembered
 * for checkout, where it can still be changed.
 */
export function DeliveryEstimate() {
  const { location, chosen, setLocation } = useDeliveryLocation();
  const [editing, setEditing] = useState(false);
  const quote = chosen ? quoteFor(location) : null;
  return (
    <div className="rounded-lg border border-line bg-canvas p-3">
      <div className="flex items-start gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-surface text-navy"><Truck aria-hidden className="size-5" /></span>
        <div className="min-w-0 flex-1 text-sm" aria-live="polite">
          {quote ? (
            <>
              <p className="font-semibold text-navy">Delivery to {shortLocation(location)}</p>
              <p className="text-muted">
                Arrives in {quote.days[0]}–{quote.days[1]} days · <span className="font-medium text-ink">{formatMoney(String(quote.feePesewas))}</span> delivery
              </p>
            </>
          ) : (
            <>
              <p className="font-semibold text-navy">Delivery across Ghana</p>
              <p className="text-muted">Enter your area to see the delivery fee and arrival time.</p>
            </>
          )}
        </div>
        {!editing ? (
          <button type="button" onClick={() => setEditing(true)} className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-md px-2 text-sm font-semibold text-navy underline-offset-4 hover:underline">
            <MapPin aria-hidden className="size-4" />{quote ? "Change" : "Check"}
          </button>
        ) : null}
      </div>
      {editing ? (
        <div className="mt-3">
          <LocationSearch autoFocus label="Your area, town or landmark" onSelect={(l) => { setLocation(l); setEditing(false); }} />
          <button type="button" onClick={() => setEditing(false)} className="mt-2 min-h-11 text-sm font-medium text-muted hover:underline">Cancel</button>
        </div>
      ) : null}
    </div>
  );
}

"use client";
import { useEffect, useId, useRef, useState } from "react";
import { LoaderCircle, LocateFixed, MapPin } from "lucide-react";
import { fieldClass } from "@/components/ui/input";
import { cn } from "@/lib/cn";
import { formatLocation, fromPhoton, searchLocalPlaces, type DeliveryLocation } from "../location";

// OpenStreetMap search (Photon): free, no key, limited to Ghana. Only the typed text or the
// coordinates the customer chose to share are sent; built-in suggestions work without it.
const PHOTON = "https://photon.komoot.io";
const GHANA_BBOX = "-3.26,4.74,1.20,11.17";
type PhotonFeature = { properties: Record<string, string>; geometry?: { coordinates?: [number, number] } };

function dedupe(list: DeliveryLocation[]): DeliveryLocation[] {
  const seen = new Set<string>();
  return list.filter((l) => {
    const k = `${l.place}|${l.city}|${l.details ?? ""}`.toLowerCase();
    return seen.has(k) ? false : (seen.add(k), true);
  });
}

/**
 * Address autocomplete for Ghana: instant suggestions from the built-in list, street-level results
 * from OpenStreetMap as you type, and "Use my current location".
 */
export function LocationSearch({ onSelect, autoFocus, label = "Search for your area, street or landmark", className }: {
  onSelect: (l: DeliveryLocation) => void;
  autoFocus?: boolean;
  label?: string;
  className?: string;
}) {
  const id = useId();
  const [q, setQ] = useState("");
  const [remote, setRemote] = useState<DeliveryLocation[]>([]);
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const local = searchLocalPlaces(q, 6);
  const results = q.trim() ? dedupe([...local, ...remote]).slice(0, 8) : [];

  useEffect(() => {
    const term = q.trim();
    if (term.length < 3) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setBusy(true);
      fetch(`${PHOTON}/api/?q=${encodeURIComponent(term)}&limit=6&lang=en&bbox=${GHANA_BBOX}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d: { features?: PhotonFeature[] }) => setRemote((d.features ?? []).map((f) => fromPhoton(f.properties, f.geometry?.coordinates)).filter((x): x is DeliveryLocation => !!x)))
        .catch(() => { /* offline or blocked: built-in suggestions still work */ })
        .finally(() => setBusy(false));
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);

  function choose(l: DeliveryLocation) {
    onSelect(l);
    setQ("");
    setRemote([]);
  }

  function useMyLocation() {
    if (!("geolocation" in navigator)) return setGeoError("Location is not available on this device.");
    setLocating(true);
    setGeoError("");
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const r = await fetch(`${PHOTON}/reverse?lat=${coords.latitude}&lon=${coords.longitude}&lang=en`);
          const d = (await r.json()) as { features?: PhotonFeature[] };
          const l = d.features?.[0] ? fromPhoton(d.features[0].properties, [coords.longitude, coords.latitude]) : null;
          if (l) choose(l);
          else setGeoError("We couldn't find an address in Ghana here. Search for your area instead.");
        } catch {
          setGeoError("We couldn't look up your location. Search for your area instead.");
        } finally {
          setLocating(false);
        }
      },
      () => { setLocating(false); setGeoError("Location permission was not given. Search for your area instead."); },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  const listId = `${id}-list`;
  return (
    <div className={cn("space-y-2", className)}>
      <div className="relative">
        <label htmlFor={`${id}-q`} className="sr-only">{label}</label>
        <MapPin aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-navy" />
        <input
          ref={inputRef}
          id={`${id}-q`}
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={results.length ? `${id}-o${active}` : undefined}
          autoComplete="off"
          autoFocus={autoFocus}
          value={q}
          placeholder="Search area, street or landmark"
          onChange={(e) => { setQ(e.target.value); setActive(0); if (e.target.value.trim().length < 3) setRemote([]); }}
          onKeyDown={(e) => {
            if (!results.length) return;
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % results.length); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + results.length) % results.length); }
            else if (e.key === "Enter") { e.preventDefault(); choose(results[active]!); }
            else if (e.key === "Escape") setQ("");
          }}
          className={cn(fieldClass, "h-12 pr-10 pl-10")}
        />
        {busy ? <LoaderCircle aria-hidden className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted" /> : null}
        {results.length ? (
          <ul id={listId} role="listbox" aria-label="Address suggestions" className="absolute inset-x-0 top-full z-50 mt-1 max-h-80 overflow-y-auto rounded-md border border-line bg-surface py-1 shadow-raised">
            {results.map((l, i) => (
              <li
                key={`${l.place}-${l.city}-${l.details ?? ""}-${i}`}
                id={`${id}-o${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => { e.preventDefault(); choose(l); }}
                onMouseEnter={() => setActive(i)}
                className={cn("flex cursor-pointer items-start gap-3 px-3 py-2.5 text-sm", i === active ? "bg-navy-50" : "hover:bg-canvas")}
              >
                <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
                <span className="min-w-0">
                  <span className="block truncate font-medium text-navy">{l.details ? `${l.details}, ${l.place}` : l.place}</span>
                  <span className="block truncate text-xs text-muted">{formatLocation({ ...l, place: l.city })}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <button type="button" onClick={useMyLocation} disabled={locating} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-navy hover:underline disabled:opacity-60">
        {locating ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <LocateFixed aria-hidden className="size-4" />}
        Use my current location
      </button>
      {geoError ? <p role="status" className="text-xs text-danger">{geoError}</p> : null}
    </div>
  );
}

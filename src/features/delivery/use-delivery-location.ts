"use client";
import { useCallback, useSyncExternalStore } from "react";
import { DEFAULT_LOCATION, parseLocation, type DeliveryLocation } from "./location";
import { searchLocalPlaces } from "./location";

const KEY = "espr.deliver-to.v2";
const LEGACY_KEY = "espr.deliver-to.v1";
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: DeliveryLocation } = { raw: null, value: DEFAULT_LOCATION };

function read(): DeliveryLocation {
  const raw = window.localStorage.getItem(KEY);
  if (raw === cache.raw && raw !== null) return cache.value;
  let value: DeliveryLocation | null = null;
  try { value = raw ? parseLocation(JSON.parse(raw)) : null; } catch { value = null; }
  if (!value) {
    // Earlier versions stored a city name only.
    const legacy = window.localStorage.getItem(LEGACY_KEY);
    value = (legacy && searchLocalPlaces(legacy, 1).find((p) => p.place === legacy)) || DEFAULT_LOCATION;
  }
  cache = { raw, value };
  return value;
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === KEY && l();
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(l); window.removeEventListener("storage", onStorage); };
}

/**
 * The customer's delivery location, kept on this device. Chosen at checkout and reused for the
 * next order. `chosen` is false until the customer has picked a place themselves.
 */
export function useDeliveryLocation() {
  const location = useSyncExternalStore(subscribe, read, () => DEFAULT_LOCATION);
  const chosen = useSyncExternalStore(subscribe, () => window.localStorage.getItem(KEY) !== null, () => false);
  const setLocation = useCallback((next: DeliveryLocation) => {
    try { window.localStorage.setItem(KEY, JSON.stringify(next)); } catch { cache = { raw: cache.raw, value: next }; }
    listeners.forEach((l) => l());
  }, []);
  return { location, chosen, setLocation };
}

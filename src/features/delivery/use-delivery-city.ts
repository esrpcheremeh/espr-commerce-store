"use client";
import { useCallback, useSyncExternalStore } from "react";
import { GHANA_CITIES } from "@/config/locale";

const KEY = "espr.deliver-to.v1";
const DEFAULT_CITY = "Accra";
const listeners = new Set<() => void>();

function read(): string {
  const v = window.localStorage.getItem(KEY);
  return v && (GHANA_CITIES as readonly string[]).includes(v) ? v : DEFAULT_CITY;
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === KEY && l();
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(l); window.removeEventListener("storage", onStorage); };
}

/** Preferred delivery city (browser only, not personal data). Used for display until checkout exists. */
export function useDeliveryCity() {
  const city = useSyncExternalStore(subscribe, read, () => DEFAULT_CITY);
  const setCity = useCallback((c: string) => {
    try { window.localStorage.setItem(KEY, c); } catch { /* storage blocked */ }
    listeners.forEach((l) => l());
  }, []);
  return { city, setCity };
}

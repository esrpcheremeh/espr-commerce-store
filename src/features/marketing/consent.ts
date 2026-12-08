"use client";
import { useCallback, useSyncExternalStore } from "react";

/** The visitor's answer to the cookie banner, kept on this device. A browser GPC signal always means "denied". */
export type Consent = "granted" | "denied" | null;
const KEY = "espr.ads-consent.v1";
const listeners = new Set<() => void>();

function read(): Consent {
  // A Global Privacy Control signal from the browser is an opt-out of advertising cookies.
  if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true) return "denied";
  const v = window.localStorage.getItem(KEY);
  return v === "granted" || v === "denied" ? v : null;
}
function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === KEY && l();
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(l); window.removeEventListener("storage", onStorage); };
}

export function useAdsConsent() {
  const consent = useSyncExternalStore(subscribe, read, () => null);
  const setConsent = useCallback((v: Consent) => {
    try { if (v) window.localStorage.setItem(KEY, v); else window.localStorage.removeItem(KEY); } catch { /* private mode */ }
    listeners.forEach((l) => l());
  }, []);
  return { consent, setConsent };
}

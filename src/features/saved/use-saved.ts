"use client";
import { useCallback, useSyncExternalStore } from "react";

const KEY = "espr.saved.v1";
const MAX = 100;
const listeners = new Set<() => void>();
let cache: { raw: string | null; ids: readonly string[] } = { raw: null, ids: [] };
const EMPTY: readonly string[] = [];

function read(): readonly string[] {
  const raw = window.localStorage.getItem(KEY);
  if (raw !== cache.raw) {
    let ids: string[] = [];
    try {
      const v: unknown = JSON.parse(raw ?? "[]");
      if (Array.isArray(v)) ids = v.filter((x): x is string => typeof x === "string" && x.length <= 120).slice(0, MAX);
    } catch { /* malformed: start empty */ }
    cache = { raw, ids };
  }
  return cache.ids;
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === KEY && l();
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(l); window.removeEventListener("storage", onStorage); };
}

/** Saved (wish-listed) product slugs, kept in this browser only. */
export function useSaved() {
  const ids = useSyncExternalStore(subscribe, read, () => EMPTY);
  const toggle = useCallback((slug: string) => {
    const cur = read();
    const next = cur.includes(slug) ? cur.filter((s) => s !== slug) : [slug, ...cur].slice(0, MAX);
    try { window.localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
    listeners.forEach((l) => l());
  }, []);
  return { ids, toggle };
}

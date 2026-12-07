"use client";
import { useCallback, useSyncExternalStore } from "react";

const KEY = "espr.recently-viewed.v1";
const MAX = 12;
const listeners = new Set<() => void>();
let cache: { raw: string | null; slugs: readonly string[] } = { raw: null, slugs: [] };
const EMPTY: readonly string[] = [];

function read(): readonly string[] {
  const raw = window.localStorage.getItem(KEY);
  if (raw !== cache.raw) {
    let slugs: string[] = [];
    try {
      const v: unknown = JSON.parse(raw ?? "[]");
      if (Array.isArray(v)) slugs = v.filter((x): x is string => typeof x === "string" && /^[a-z0-9-]{1,120}$/.test(x)).slice(0, MAX);
    } catch { /* malformed: start empty */ }
    cache = { raw, slugs };
  }
  return cache.slugs;
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

/** Products this browser opened most recently (slugs only, newest first). Never leaves the device. */
export function useRecentlyViewed() {
  const slugs = useSyncExternalStore(subscribe, read, () => EMPTY);
  const remember = useCallback((slug: string) => {
    const next = [slug, ...read().filter((s) => s !== slug)].slice(0, MAX);
    try { window.localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
    listeners.forEach((l) => l());
  }, []);
  return { slugs, remember };
}

"use client";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { parseOrders, type LocalOrder } from "./local-orders";

const KEY = "espr.orders.v1";
const listeners = new Set<() => void>();
const EMPTY: LocalOrder[] = [];
let cache: { raw: string | null; orders: LocalOrder[] } = { raw: null, orders: EMPTY };

function read(): LocalOrder[] {
  const raw = window.localStorage.getItem(KEY);
  if (raw !== cache.raw) cache = { raw, orders: parseOrders(raw) };
  return cache.orders;
}

function write(next: LocalOrder[]) {
  try { window.localStorage.setItem(KEY, JSON.stringify(next.slice(0, 50))); } catch { cache = { raw: cache.raw, orders: next }; }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === KEY && l();
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(l); window.removeEventListener("storage", onStorage); };
}

/** Orders placed on this device, newest first. */
export function useLocalOrders() {
  const orders = useSyncExternalStore(subscribe, read, () => EMPTY);
  return {
    orders,
    add: useCallback((o: LocalOrder) => write([o, ...read()]), []),
    cancel: useCallback((number: string) => write(read().map((o) => (o.number === number && !o.cancelledAt ? { ...o, cancelledAt: new Date().toISOString() } : o))), []),
  };
}

/** Current time, ticking so order progress updates on screen. */
export function useNow(intervalMs = 5000): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const t = setInterval(tick, intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

"use client";
import { useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "./browser";

/**
 * Live database changes (Instant Updates doctrine, constitution section 13). One shared Realtime
 * channel per table set for the whole page, however many components listen; row access is decided
 * by the tables' RLS (customers see their own orders, staff see everything). Only tables published
 * by migration 20261215100000 can be watched. Changes are batched (one callback per burst), and on
 * every (re)connection listeners are called once to catch up on anything missed while offline.
 * When the channel is down, `useLiveTables` falls back to a slow check while the page is visible.
 */
export type LiveTable = "orders" | "order_events" | "payment_transactions" | "product_variants" | "products" | "product_reviews" | "marketing_contacts";

type Entry = { channel: RealtimeChannel; listeners: Set<() => void>; live: boolean; statusListeners: Set<() => void>; timer?: number };
const channels = new Map<string, Entry>();
const BATCH_MS = 400;

function notify(e: Entry) {
  window.clearTimeout(e.timer);
  e.timer = window.setTimeout(() => e.listeners.forEach((l) => l()), BATCH_MS);
}

function join(tables: LiveTable[], listener: () => void, onStatus: () => void): (() => void) | null {
  const sb = getSupabaseBrowserClient();
  if (!sb) return null;
  const key = [...tables].sort().join(",");
  let e = channels.get(key);
  if (!e) {
    let channel = sb.channel(`live:${key}`);
    for (const table of tables) channel = channel.on("postgres_changes", { event: "*", schema: "public", table }, () => notify(entry));
    const entry: Entry = { channel, listeners: new Set(), statusListeners: new Set(), live: false };
    e = entry;
    channels.set(key, entry);
    channel.subscribe((status) => {
      const wasLive = entry.live;
      entry.live = status === "SUBSCRIBED";
      if (entry.live) notify(entry); // catch up after (re)connecting
      if (wasLive !== entry.live) entry.statusListeners.forEach((l) => l());
    });
  }
  const entry = e;
  entry.listeners.add(listener);
  entry.statusListeners.add(onStatus);
  return () => {
    entry.listeners.delete(listener);
    entry.statusListeners.delete(onStatus);
    if (entry.listeners.size === 0) {
      window.clearTimeout(entry.timer);
      channels.delete(key);
      void sb.removeChannel(entry.channel);
    }
  };
}

/** Calls `onChange` when any of `tables` changes (as this user may see it). Returns whether the live link is up. */
export function useLiveTables(tables: readonly LiveTable[], onChange: () => void, { enabled = true, fallbackMs = 60_000 }: { enabled?: boolean; fallbackMs?: number } = {}): boolean {
  const cb = useRef(onChange);
  useEffect(() => { cb.current = onChange; }, [onChange]);
  const [live, setLive] = useState(false);
  const key = tables.join(",");

  useEffect(() => {
    if (!enabled) return;
    const list = key.split(",") as LiveTable[];
    let current = false;
    const onStatus = () => {
      const e = channels.get([...list].sort().join(","));
      current = !!e?.live;
      setLive(current);
    };
    const leave = join(list, () => cb.current(), onStatus);
    onStatus(); // the shared channel may already be live
    // Fallback while the live link is down: a slow check, only while the page is visible.
    const t = window.setInterval(() => { if (!current && document.visibilityState === "visible") cb.current(); }, fallbackMs);
    const onWake = () => { if (document.visibilityState === "visible") cb.current(); };
    document.addEventListener("visibilitychange", onWake);
    window.addEventListener("online", onWake);
    return () => {
      leave?.();
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", onWake);
      window.removeEventListener("online", onWake);
    };
  }, [key, enabled, fallbackMs]);

  return live;
}

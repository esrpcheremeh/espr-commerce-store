"use client";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { ServerVariant } from "@/features/cart/cart-model";
import type { CatalogProduct } from "./types";

/**
 * Live prices and stock for product cards and product pages (owner 2026-12-14: changes show
 * without reloading). One shared check for the whole page: every mounted component registers its
 * variant ids, and a single request refreshes them all every 15 seconds while the page is visible,
 * and at once on return to the tab or reconnection. Server-rendered values show until then.
 */
const REFRESH_MS = 15_000;
const CHUNK = 100;
const known = new Map<string, ServerVariant | null>();
const wanted = new Map<number, string[]>();
const listeners = new Set<() => void>();
let version = 0;
let nextId = 0;
let timer: number | undefined;
let pending: number | undefined;
let inFlight = false;

async function refresh() {
  if (inFlight || typeof document === "undefined" || document.visibilityState !== "visible") return;
  const ids = [...new Set([...wanted.values()].flat())];
  if (!ids.length) return;
  inFlight = true;
  try {
    for (let i = 0; i < ids.length; i += CHUNK) {
      const chunk = ids.slice(i, i + CHUNK);
      const r = await fetch("/api/catalog/variants", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: chunk }), cache: "no-store" });
      if (!r.ok) return; // keep what is shown; the next check tries again
      const d = (await r.json()) as { variants: ServerVariant[] };
      const byId = new Map(d.variants.map((v) => [v.variantId, v]));
      for (const id of chunk) known.set(id, byId.get(id) ?? null);
    }
    version++;
    listeners.forEach((l) => l());
  } catch {
    // Offline or blocked: keep what is shown.
  } finally {
    inFlight = false;
  }
}

function soon() {
  window.clearTimeout(pending);
  pending = window.setTimeout(() => void refresh(), 50);
}

const onWake = () => soon();

function start() {
  if (timer !== undefined) return;
  timer = window.setInterval(() => void refresh(), REFRESH_MS);
  document.addEventListener("visibilitychange", onWake);
  window.addEventListener("focus", onWake);
  window.addEventListener("online", onWake);
}

function stop() {
  window.clearInterval(timer);
  timer = undefined;
  document.removeEventListener("visibilitychange", onWake);
  window.removeEventListener("focus", onWake);
  window.removeEventListener("online", onWake);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The product with live price and stock applied to its variants (unchanged until the first check). */
export function useLiveProduct(product: CatalogProduct): CatalogProduct {
  const key = product.variants.map((v) => v.id).join(",");
  useEffect(() => {
    const id = nextId++;
    wanted.set(id, key.split(","));
    start();
    soon();
    return () => {
      wanted.delete(id);
      if (wanted.size === 0) stop();
    };
  }, [key]);
  const v = useSyncExternalStore(subscribe, () => version, () => 0);
  return useMemo(() => (v === 0 ? product : withLive(product)), [product, v]);
}

function withLive(product: CatalogProduct): CatalogProduct {
  let changed = false;
  const variants = product.variants.map((x) => {
    const s = known.get(x.id);
    if (s === undefined) return x;
    const next = s === null
      ? { ...x, inStock: false }
      : { ...x, pricePesewas: s.pricePesewas, compareAtPesewas: s.compareAtPesewas ?? null, inStock: s.inStock };
    if (next.inStock !== x.inStock || next.pricePesewas !== x.pricePesewas || next.compareAtPesewas !== x.compareAtPesewas) changed = true;
    return next;
  });
  return changed ? { ...product, variants } : product;
}

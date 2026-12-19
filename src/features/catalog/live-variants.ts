"use client";
import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import type { ServerVariant } from "@/features/cart/cart-model";
import type { CatalogProduct } from "./types";

/**
 * Live prices and stock for product cards and product pages (owner 2026-12-14: changes show
 * without reloading). One shared check for the whole page: every mounted component registers its
 * variant ids, and a single request checks them all when they first show, at once on return to the
 * tab or reconnection, and (product pages only, `poll`) every 60 seconds while the page is visible.
 * Server-rendered values show until the first answer. No request runs for a hidden page.
 */
const REFRESH_MS = 60_000;
const CHUNK = 100;
const known = new Map<string, ServerVariant | null>();
const wanted = new Map<number, string[]>();
const pollers = new Set<number>();
const listeners = new Set<() => void>();
let version = 0;
let nextId = 0;
let timer: number | undefined;
let pending: number | undefined;
let inFlight = false;
let listening = false;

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

function start(poll: boolean) {
  if (poll && timer === undefined) timer = window.setInterval(() => void refresh(), REFRESH_MS);
  if (listening) return;
  listening = true;
  document.addEventListener("visibilitychange", onWake);
  window.addEventListener("focus", onWake);
  window.addEventListener("online", onWake);
}

function stop() {
  if (pollers.size === 0) { window.clearInterval(timer); timer = undefined; }
  if (wanted.size > 0) return;
  listening = false;
  document.removeEventListener("visibilitychange", onWake);
  window.removeEventListener("focus", onWake);
  window.removeEventListener("online", onWake);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * True inside an admin preview of a product that is not in the store yet: cards and the product page
 * show the editor's values as they are, with no live price or stock check and no ad events.
 */
export const CatalogPreviewContext = createContext(false);

/** The product with live price and stock applied to its variants (unchanged until the first check). */
export function useLiveProduct(product: CatalogProduct, { poll = false }: { poll?: boolean } = {}): CatalogProduct {
  const preview = useContext(CatalogPreviewContext);
  const key = product.variants.map((v) => v.id).join(",");
  useEffect(() => {
    if (preview) return;
    const id = nextId++;
    wanted.set(id, key.split(","));
    if (poll) pollers.add(id);
    start(poll);
    soon();
    return () => {
      wanted.delete(id);
      pollers.delete(id);
      stop();
    };
  }, [key, poll, preview]);
  const v = useSyncExternalStore(subscribe, () => version, () => 0);
  return useMemo(() => (v === 0 || preview ? product : withLive(product)), [product, v, preview]);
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

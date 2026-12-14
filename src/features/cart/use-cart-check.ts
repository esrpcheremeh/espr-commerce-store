"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { lineTotal } from "@/lib/money/format";
import { totalSavings } from "@/features/catalog/pricing";
import { applyServerChanges, reconcile, type CartUpdate, type ReconciledLine, type ServerVariant } from "./cart-model";
import { readCart, useCart, useHydrated, writeCart } from "./use-cart";

type Check = { key: string; state: "ok" | "error"; variants: ServerVariant[] };

/** How often an open cart or checkout rechecks prices and stock while the page is visible. */
export const LIVE_CHECK_MS = 15_000;

/**
 * Cart lines checked against live server prices and stock (shared by cart and checkout).
 *
 * Live and automatic (owner 2026-12-14): the check repeats every 15 seconds while the page is
 * visible, and at once when the customer returns to the tab or comes back online. Changes are
 * applied to the saved cart with no customer action: sold-out and discontinued items are removed,
 * prices and names are updated, and `updates` says what changed so the page can tell the customer.
 * Pass `live: false` while an order is being placed so the cart is not changed under it.
 *
 * `payable` excludes out-of-stock and unavailable lines. `savings` is what the payable lines save
 * against their verified original prices (already reflected in `subtotal`; display only).
 */
export function useCartCheck({ live = true }: { live?: boolean } = {}) {
  const hydrated = useHydrated();
  const cart = useCart();
  const { state } = cart;
  const [result, setResult] = useState<Check | null>(null);
  const [tick, setTick] = useState(0);
  const [updates, setUpdates] = useState<CartUpdate[]>([]);
  const liveRef = useRef(live);
  useEffect(() => { liveRef.current = live; }, [live]);
  const idsKey = state.lines.map((l) => l.variantId).sort().join(",");
  // A result is only valid for the exact set of variants it was fetched for.
  const check = useMemo(
    () => (result && result.key === idsKey ? result : { key: idsKey, state: idsKey ? ("loading" as const) : ("ok" as const), variants: [] as ServerVariant[] }),
    [result, idsKey],
  );

  useEffect(() => {
    if (!hydrated || !idsKey) return;
    const ctrl = new AbortController();
    fetch("/api/catalog/variants", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: idsKey.split(",") }), signal: ctrl.signal, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { variants: ServerVariant[] }) => {
        setResult({ key: idsKey, state: "ok", variants: d.variants });
        // Apply what the store reports to the saved cart (other open tabs follow through storage events).
        if (!liveRef.current) return;
        const applied = applyServerChanges(readCart(), d.variants);
        if (!applied) return;
        writeCart(applied.next);
        if (applied.updates.length) setUpdates((prev) => [...prev, ...applied.updates].slice(-6));
      })
      // A failed background recheck keeps the last good result for the same items.
      .catch((e: Error) => e.name !== "AbortError" && setResult((prev) => (prev && prev.key === idsKey && prev.state === "ok" ? prev : { key: idsKey, state: "error", variants: [] })));
    return () => ctrl.abort();
  }, [hydrated, idsKey, tick]);

  // Recheck on a timer while visible, and immediately on return to the tab or reconnection.
  useEffect(() => {
    if (!hydrated || !live || !idsKey) return;
    const refresh = () => { if (document.visibilityState === "visible") setTick((t) => t + 1); };
    const timer = window.setInterval(refresh, LIVE_CHECK_MS);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [hydrated, live, idsKey]);

  const lines = useMemo(() => (check.state === "ok" ? reconcile(state, check.variants) : state.lines.map((l): ReconciledLine => ({ ...l, status: "ok" }))), [state, check]);
  const payable = lines.filter((l) => l.status === "ok" || l.status === "price-changed");
  const subtotal = payable.reduce((sum, l) => sum + lineTotal(l.pricePesewas, l.quantity), 0n);
  const savings = check.state === "ok" ? totalSavings(payable) : 0n;
  const refresh = useCallback(() => setTick((t) => t + 1), []);
  const dismissUpdates = useCallback(() => setUpdates([]), []);
  return { ...cart, hydrated, check: check.state, lines, payable, subtotal, savings, changed: lines.some((l) => l.status !== "ok"), updates, dismissUpdates, refresh };
}

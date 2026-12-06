"use client";
import { useEffect, useMemo, useState } from "react";
import { lineTotal } from "@/lib/money/format";
import { reconcile, type ServerVariant } from "./cart-model";
import { useCart, useHydrated } from "./use-cart";

type Check = { key: string; state: "ok" | "error"; variants: ServerVariant[] };

/**
 * Cart lines checked against current server prices and stock (shared by cart and checkout).
 * `payable` excludes out-of-stock and unavailable lines.
 */
export function useCartCheck() {
  const hydrated = useHydrated();
  const cart = useCart();
  const { state } = cart;
  const [result, setResult] = useState<Check | null>(null);
  const idsKey = state.lines.map((l) => l.variantId).sort().join(",");
  // A result is only valid for the exact set of variants it was fetched for.
  const check = useMemo(
    () => (result && result.key === idsKey ? result : { key: idsKey, state: idsKey ? ("loading" as const) : ("ok" as const), variants: [] as ServerVariant[] }),
    [result, idsKey],
  );

  useEffect(() => {
    if (!hydrated || !idsKey) return;
    const ctrl = new AbortController();
    fetch("/api/catalog/variants", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: idsKey.split(",") }), signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { variants: ServerVariant[] }) => setResult({ key: idsKey, state: "ok", variants: d.variants }))
      .catch((e: Error) => e.name !== "AbortError" && setResult({ key: idsKey, state: "error", variants: [] }));
    return () => ctrl.abort();
  }, [hydrated, idsKey]);

  const lines = useMemo(() => (check.state === "ok" ? reconcile(state, check.variants) : state.lines.map((l) => ({ ...l, status: "ok" as const }))), [state, check]);
  const payable = lines.filter((l) => l.status === "ok" || l.status === "price-changed");
  const subtotal = payable.reduce((sum, l) => sum + lineTotal(l.pricePesewas, l.quantity), 0n);
  return { ...cart, hydrated, check: check.state, lines, payable, subtotal, changed: lines.some((l) => l.status !== "ok") };
}

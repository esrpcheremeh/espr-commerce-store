"use client";
import { useCallback, useSyncExternalStore } from "react";
import { EMPTY_CART, addLine, parseCart, removeLine, setQuantity, type CartLine, type CartState } from "./cart-model";

const KEY = "espr.cart.v1";
const listeners = new Set<() => void>();
let cache: { raw: string | null; state: CartState } = { raw: null, state: EMPTY_CART };

/** The saved cart as it is now (not a render snapshot). */
export function readCart(): CartState {
  const raw = window.localStorage.getItem(KEY);
  if (raw !== cache.raw) cache = { raw, state: parseCart(raw) };
  return cache.state;
}

/** Saves the cart and notifies every component (other tabs follow through the storage event). */
export function writeCart(next: CartState) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked (private mode): keep working in memory for this tab.
    cache = { raw: cache.raw, state: next };
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Browser cart shared across tabs. Server snapshot is empty to avoid hydration mismatch. */
export function useCart() {
  const state = useSyncExternalStore(subscribe, readCart, () => EMPTY_CART);
  return {
    state,
    add: useCallback((line: Omit<CartLine, "quantity">, qty: number) => writeCart(addLine(readCart(), line, qty)), []),
    setQuantity: useCallback((id: string, qty: number) => writeCart(setQuantity(readCart(), id, qty)), []),
    remove: useCallback((id: string) => writeCart(removeLine(readCart(), id)), []),
    clear: useCallback(() => writeCart(EMPTY_CART), []),
  };
}

/** True after hydration; used to avoid flashing an empty cart. */
export function useHydrated(): boolean {
  return useSyncExternalStore(() => () => {}, () => true, () => false);
}

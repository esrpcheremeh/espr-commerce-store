/**
 * Cart model (pure). The browser cart is a convenience cache: prices shown here are snapshots and
 * are always revalidated against the server catalogue before display totals, and will be
 * re-priced server-side at checkout (SYSTEM_DOCTRINE.md: browser state is never authoritative).
 */
export const MAX_LINE_QUANTITY = 20;
export const MAX_LINES = 50;

export type CartLine = {
  variantId: string;
  productSlug: string;
  productName: string;
  variantName: string;
  pricePesewas: string;
  quantity: number;
};

export type CartState = { lines: CartLine[] };

export const EMPTY_CART: CartState = { lines: [] };

function clampQty(q: number): number {
  if (!Number.isFinite(q)) return 1;
  return Math.min(Math.max(Math.trunc(q), 1), MAX_LINE_QUANTITY);
}

export function addLine(state: CartState, line: Omit<CartLine, "quantity">, quantity: number): CartState {
  const existing = state.lines.find((l) => l.variantId === line.variantId);
  if (existing) {
    return { lines: state.lines.map((l) => (l.variantId === line.variantId ? { ...l, ...line, quantity: clampQty(l.quantity + quantity) } : l)) };
  }
  if (state.lines.length >= MAX_LINES) return state;
  return { lines: [...state.lines, { ...line, quantity: clampQty(quantity) }] };
}

export function setQuantity(state: CartState, variantId: string, quantity: number): CartState {
  if (quantity <= 0) return removeLine(state, variantId);
  return { lines: state.lines.map((l) => (l.variantId === variantId ? { ...l, quantity: clampQty(quantity) } : l)) };
}

export function removeLine(state: CartState, variantId: string): CartState {
  return { lines: state.lines.filter((l) => l.variantId !== variantId) };
}

export function itemCount(state: CartState): number {
  return state.lines.reduce((n, l) => n + l.quantity, 0);
}

/** Parse untrusted persisted data; anything malformed is dropped. */
export function parseCart(raw: string | null): CartState {
  if (!raw) return EMPTY_CART;
  try {
    const data = JSON.parse(raw) as { lines?: unknown };
    if (!Array.isArray(data.lines)) return EMPTY_CART;
    const lines = data.lines
      .filter((l): l is CartLine =>
        typeof l === "object" && l !== null &&
        typeof (l as CartLine).variantId === "string" &&
        typeof (l as CartLine).productSlug === "string" &&
        typeof (l as CartLine).productName === "string" &&
        typeof (l as CartLine).variantName === "string" &&
        typeof (l as CartLine).pricePesewas === "string" && /^\d+$/.test((l as CartLine).pricePesewas) &&
        Number.isInteger((l as CartLine).quantity) && (l as CartLine).quantity > 0)
      .slice(0, MAX_LINES)
      .map((l) => ({ ...l, quantity: clampQty(l.quantity) }));
    return { lines };
  } catch {
    return EMPTY_CART;
  }
}

/** Current server data for a cart line. `compareAtPesewas` is the verified original price (display only). */
export type ServerVariant = { variantId: string; pricePesewas: string; compareAtPesewas?: string | null; inStock: boolean; productName: string; variantName: string; productSlug: string };

export type ReconciledLine = CartLine & { status: "ok" | "price-changed" | "out-of-stock" | "unavailable"; previousPricePesewas?: string; compareAtPesewas?: string | null };

/** Compare cart lines with current server data. */
export function reconcile(state: CartState, server: ServerVariant[]): ReconciledLine[] {
  const byId = new Map(server.map((v) => [v.variantId, v]));
  return state.lines.map((l) => {
    const s = byId.get(l.variantId);
    if (!s) return { ...l, status: "unavailable" };
    const updated = { ...l, productName: s.productName, variantName: s.variantName, productSlug: s.productSlug, pricePesewas: s.pricePesewas, compareAtPesewas: s.compareAtPesewas ?? null };
    if (!s.inStock) return { ...updated, status: "out-of-stock" };
    if (s.pricePesewas !== l.pricePesewas) return { ...updated, status: "price-changed", previousPricePesewas: l.pricePesewas };
    return { ...updated, status: "ok" };
  });
}

/** A change the store made to the cart on its own, shown once so the customer knows why. */
export type CartUpdate =
  | { kind: "removed"; productName: string; reason: "sold-out" | "unavailable" }
  | { kind: "price"; productName: string; fromPesewas: string; toPesewas: string };

/**
 * Brings the saved cart in line with the store's current data, with no customer action:
 * items that sold out or are no longer sold are removed, and prices and names are updated.
 * Returns null when nothing needs to change.
 */
export function applyServerChanges(state: CartState, server: ServerVariant[]): { next: CartState; updates: CartUpdate[] } | null {
  const updates: CartUpdate[] = [];
  const lines: CartLine[] = [];
  let changed = false;
  for (const l of reconcile(state, server)) {
    const { status, previousPricePesewas } = l;
    const line: CartLine = { variantId: l.variantId, productSlug: l.productSlug, productName: l.productName, variantName: l.variantName, pricePesewas: l.pricePesewas, quantity: l.quantity };
    if (status === "unavailable" || status === "out-of-stock") {
      updates.push({ kind: "removed", productName: l.productName, reason: status === "out-of-stock" ? "sold-out" : "unavailable" });
      changed = true;
      continue;
    }
    if (status === "price-changed" && previousPricePesewas) updates.push({ kind: "price", productName: l.productName, fromPesewas: previousPricePesewas, toPesewas: l.pricePesewas });
    const before = state.lines.find((s) => s.variantId === l.variantId);
    if (!before || before.pricePesewas !== line.pricePesewas || before.productName !== line.productName || before.variantName !== line.variantName || before.productSlug !== line.productSlug) changed = true;
    lines.push(line);
  }
  return changed ? { next: { lines }, updates } : null;
}

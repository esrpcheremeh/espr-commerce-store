"use client";
import { useEffect, useState } from "react";
import type { LocalOrder } from "./local-orders";

/**
 * Receipt delivery for an order stored online: its private link (shown as a QR code) and, when the
 * customer asked at checkout, the receipt email. The email is sent once per order, only after the
 * payment is confirmed, and the page shows what really happened (constitution section 14): sending,
 * sent, or not sent.
 */
const WANT = "espr.receipt.want";
const doneKey = (id: string) => `espr.receipt.sent.${id}`;

/** Checkout records whether the customer asked for an emailed receipt (this tab only). */
export function markReceiptWanted(want: boolean): void {
  try { if (want) sessionStorage.setItem(WANT, "1"); else sessionStorage.removeItem(WANT); } catch { /* optional */ }
}

export type ReceiptEmailState = "none" | "sending" | "sent" | "failed" | "unavailable" | "no-email";
type Answer = { url: string | null; email?: Exclude<ReceiptEmailState, "none" | "sending"> };

const asked = new Map<string, Promise<Answer | null>>();

function ask(orderId: string, send: boolean): Promise<Answer | null> {
  const k = `${orderId}:${send}`;
  if (!asked.has(k)) {
    asked.set(k, fetch("/api/orders/receipt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId, send }) })
      .then((r) => (r.ok ? (r.json() as Promise<Answer>) : null))
      .catch(() => null));
  }
  return asked.get(k)!;
}

function readDone(id: string): ReceiptEmailState | null {
  try { return (localStorage.getItem(doneKey(id)) as ReceiptEmailState | null) ?? null; } catch { return null; }
}

export function useOrderReceipt(order: LocalOrder | undefined, isNew: boolean): { url: string | null; email: ReceiptEmailState } {
  const id = order?.id;
  const paid = order?.db?.paymentStatus === "succeeded";
  const [state, setState] = useState<{ id: string; url: string | null; email: ReceiptEmailState } | null>(null);
  useEffect(() => {
    if (!id) return;
    let live = true;
    const previous = readDone(id);
    // Already being sent from this page (React may run the effect twice): wait for that answer.
    let want = asked.has(`${id}:true`);
    try { want ||= isNew && paid && !previous && sessionStorage.getItem(WANT) === "1"; } catch { /* storage blocked */ }
    if (want) {
      try { sessionStorage.removeItem(WANT); localStorage.setItem(doneKey(id), "sending"); } catch { /* optional */ }
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- shows "Sending…" at once; the answer follows
    if (want) setState({ id, url: null, email: "sending" });
    void ask(id, want).then((a) => {
      const email: ReceiptEmailState = want ? (a?.email ?? "failed") : previous && previous !== "sending" ? previous : "none";
      if (want) { try { localStorage.setItem(doneKey(id), email); } catch { /* optional */ } }
      if (live) setState({ id, url: a?.url ?? null, email });
    });
    return () => { live = false; };
  }, [id, isNew, paid]);
  return state && state.id === id ? { url: state.url, email: state.email } : { url: null, email: "none" };
}

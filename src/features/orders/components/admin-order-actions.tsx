"use client";
import { useState, useTransition } from "react";
import { IconClose, IconSuccess, IconLoading, IconOrders, IconRefunds, IconShipping } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldHint, Input, Label, Textarea } from "@/components/ui/input";
import type { OrderStatus } from "../status";
import { cancelOrder, fulfilOrder, noteOrder, refundOrder, setOrderCarrier, type AdminOrderActionResult } from "../admin-actions";
import { CARRIERS, carrierFor } from "../carrier";

type Confirm = null | "cancel" | "refund";

/** Admin: fulfilment, cancellation, refund and internal notes for one order. Money actions ask for confirmation. */
export function AdminOrderActions({ id, status, tracking, carrier, refunded, totalLabel }: { id: string; status: OrderStatus; tracking: string | null; carrier: string | null; refunded: boolean; totalLabel: string }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<AdminOrderActionResult | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [trackingInput, setTrackingInput] = useState(tracking ?? "");
  const [carrierInput, setCarrierInput] = useState(carrier ?? "");
  // Suggest the company the number belongs to; the admin confirms or changes it.
  const suggested = carrierFor(trackingInput)?.id ?? "";
  const chosen = carrierInput || suggested;
  const [reason, setReason] = useState("");
  const [restock, setRestock] = useState(true);
  const [note, setNote] = useState("");

  const run = (fn: () => Promise<AdminOrderActionResult>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      setResult(r);
      if (r.ok) { setConfirm(null); after?.(); }
    });
  const busy = pending ? <IconLoading aria-hidden className="animate-spin" /> : null;
  const canPrepare = status === "confirmed";
  const canShip = status === "confirmed" || status === "processing";
  const canDeliver = status === "shipped";
  const canCancel = status === "pending" || status === "confirmed" || status === "processing";
  const canRefund = (status === "shipped" || status === "delivered") && !refunded;

  return (
    <Card>
      <CardHeader><CardTitle>Actions</CardTitle></CardHeader>
      <CardContent className="space-y-5 text-sm">
        {canShip ? (
          <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); run(() => fulfilOrder(id, "shipped", trackingInput, chosen)); }}>
            <Label htmlFor="tracking">Tracking number</Label>
            <Input id="tracking" name="tracking" value={trackingInput} onChange={(e) => setTrackingInput(e.target.value)} autoComplete="off" maxLength={40} placeholder="e.g. 1Z 999 AA1 0123456784" />
            <FieldHint>From the carrier label. The customer sees it on their order page.</FieldHint>
            <CarrierPicker value={chosen} onChange={setCarrierInput} />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={pending}>{busy ?? <IconShipping aria-hidden />}Mark as shipped</Button>
              {canPrepare ? <Button type="button" variant="outline" disabled={pending} onClick={() => run(() => fulfilOrder(id, "processing"))}><IconOrders aria-hidden />Being prepared</Button> : null}
            </div>
          </form>
        ) : null}

        {canDeliver ? (
          <Button disabled={pending} onClick={() => run(() => fulfilOrder(id, "delivered"))}>{busy ?? <IconSuccess aria-hidden />}Mark as delivered</Button>
        ) : null}

        {status === "shipped" || status === "delivered" ? (
          <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); run(() => setOrderCarrier(id, carrierInput)); }}>
            <CarrierPicker value={carrierInput} onChange={setCarrierInput} />
            <Button type="submit" variant="outline" size="sm" disabled={pending || !carrierInput || carrierInput === carrier}>Save shipping company</Button>
          </form>
        ) : null}

        {canCancel ? (
          confirm === "cancel" ? (
            <div className="space-y-2 rounded-md border border-danger/40 bg-danger/5 p-3" role="group" aria-label="Confirm cancellation">
              <p className="font-semibold text-navy">Cancel this order?</p>
              <p className="text-muted">Stock goes back and {totalLabel} is refunded in full. This cannot be undone.</p>
              <div className="flex flex-wrap gap-2">
                <Button variant="danger" disabled={pending} onClick={() => run(() => cancelOrder(id))}>{busy ?? <IconClose aria-hidden />}Yes, cancel order</Button>
                <Button variant="outline" disabled={pending} onClick={() => setConfirm(null)}>Keep order</Button>
              </div>
            </div>
          ) : (
            <Button variant="outline" disabled={pending} onClick={() => { setResult(null); setConfirm("cancel"); }}><IconClose aria-hidden />Cancel order</Button>
          )
        ) : null}

        {canRefund ? (
          confirm === "refund" ? (
            <form className="space-y-2 rounded-md border border-danger/40 bg-danger/5 p-3" onSubmit={(e) => { e.preventDefault(); run(() => refundOrder(id, reason, restock)); }}>
              <p className="font-semibold text-navy">Refund {totalLabel} in full</p>
              <Label htmlFor="refund-reason">Reason (staff only)</Label>
              <Input id="refund-reason" value={reason} onChange={(e) => setReason(e.target.value)} required maxLength={300} placeholder="e.g. Returned unopened" />
              <label className="flex min-h-11 items-center gap-2">
                <input type="checkbox" className="size-4 accent-navy" checked={restock} onChange={(e) => setRestock(e.target.checked)} />
                Put the items back in stock
              </label>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" variant="danger" disabled={pending || !reason.trim()}>{busy ?? <IconRefunds aria-hidden />}Refund now</Button>
                <Button type="button" variant="outline" disabled={pending} onClick={() => setConfirm(null)}>Back</Button>
              </div>
            </form>
          ) : (
            <Button variant="outline" disabled={pending} onClick={() => { setResult(null); setConfirm("refund"); }}><IconRefunds aria-hidden />Refund order</Button>
          )
        ) : null}

        {!canShip && !canDeliver && !canCancel && !canRefund ? (
          <p className="text-muted">{status === "cancelled" ? "This order was cancelled." : refunded ? "This order was refunded." : "Nothing to do."}</p>
        ) : null}

        <form className="space-y-2 border-t border-line pt-4" onSubmit={(e) => { e.preventDefault(); run(() => noteOrder(id, note), () => setNote("")); }}>
          <Label htmlFor="order-note">Internal note</Label>
          <Textarea id="order-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2} placeholder="Only staff see this" />
          <Button type="submit" variant="outline" size="sm" disabled={pending || !note.trim()}>Add note</Button>
        </form>

        <p role="status" aria-live="polite" className={result ? (result.ok ? "font-medium text-success" : "font-medium text-danger") : "sr-only"}>{result?.message ?? ""}</p>
      </CardContent>
    </Card>
  );
}

/** UPS, USPS, FedEx or DHL as large tap targets; required before a real order ships. */
function CarrierPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold text-ink">Shipping company</legend>
      <div className="grid grid-cols-4 gap-2" role="radiogroup">
        {CARRIERS.map((c) => (
          <label key={c.id} className={cn("flex min-h-11 cursor-pointer items-center justify-center rounded-md border text-sm font-semibold", value === c.id ? "border-navy bg-navy text-white" : "border-line bg-surface text-navy hover:bg-canvas")}>
            <input type="radio" name="carrier" value={c.id} checked={value === c.id} onChange={() => onChange(c.id)} className="sr-only" />
            {c.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

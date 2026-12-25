import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminPageHeader } from "@/components/shared/admin-page";
import { formatMoney } from "@/lib/money/format";
import { formatStoreDate } from "@/lib/time/format";
import { OrderStatusBadge } from "@/features/orders/components/order-status-badge";
import { getAdminOrder } from "@/features/orders/server/admin-orders";
import { AdminOrderActions } from "@/features/orders/components/admin-order-actions";
import { carrierFor } from "@/features/orders/carrier";
import { paymentLabel } from "@/features/orders/payment-label";
import { ADMIN_STATUS_LABEL, asOrderStatus } from "@/features/orders/status";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "Order" };

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getAdminContext();
  const o = await getAdminOrder(ctx, id);
  if (!o) notFound();
  return (
    <>
      <Link href="/admin/orders" className="mb-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-navy hover:underline"><ChevronLeft aria-hidden className="size-4" /> Orders</Link>
      <AdminPageHeader title={`Order #${o.orderNumber}`} description={`${o.customer} · ${formatStoreDate(o.createdAt, true)}`} actions={<OrderStatusBadge status={o.status} audience="admin" />} />
      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader><CardTitle>Items</CardTitle></CardHeader>
          <CardContent>
            <ul className="divide-y divide-line">
              {o.items.map((it) => (
                <li key={it.sku} className="flex justify-between gap-3 py-3 text-sm">
                  <span className="min-w-0"><span className="font-medium text-navy">{it.name}</span><span className="block text-muted">{it.variant} · {it.sku} · {it.qty} × {formatMoney(it.unitPesewas)}</span></span>
                  <span className="font-semibold tabular-nums">{formatMoney(it.linePesewas)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{formatMoney(o.subtotalPesewas)}</dd></div>
              <div className="flex justify-between"><dt>{o.address.country === "US" ? "Shipping" : "Delivery"}</dt><dd className="tabular-nums">{formatMoney(o.deliveryPesewas)}</dd></div>
              {o.taxPesewas !== "0" ? <div className="flex justify-between"><dt>Sales tax</dt><dd className="tabular-nums">{formatMoney(o.taxPesewas)}</dd></div> : null}
              {o.discountPesewas !== "0" ? <div className="flex justify-between"><dt>Discount</dt><dd className="tabular-nums">-{formatMoney(o.discountPesewas)}</dd></div> : null}
              <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd className="tabular-nums">{formatMoney(o.totalPesewas)}</dd></div>
            </dl>
          </CardContent>
        </Card>
        <div className="space-y-6">
          {ctx.mode === "live" ? <AdminOrderActions id={o.id} status={o.status} tracking={o.trackingNumber} carrier={o.carrier} refunded={o.payments.some((p) => p.type === "refund" && p.status === "succeeded")} totalLabel={formatMoney(o.totalPesewas)} /> : null}
          <Card>
            <CardHeader><CardTitle>Delivery</CardTitle></CardHeader>
            <CardContent className="text-sm">
              <address className="not-italic">{[o.address.recipient_name, o.address.address_line, o.address.address_line2, o.address.country === "US" ? [o.address.city, [o.address.region, o.address.postal_code].filter(Boolean).join(" ")].join(", ") : null, o.address.country === "US" ? null : o.address.city, o.address.country === "US" ? null : o.address.region, o.address.digital_address, o.address.phone, o.address.email].filter(Boolean).map((v) => <span key={v} className="block">{v}</span>)}</address>
              <p className="mt-2 text-muted">Tracking number: {o.trackingNumber ?? "not assigned yet"}{o.trackingNumber ? ` · ${carrierFor(o.trackingNumber, o.carrier)?.name ?? "shipping company not set"}` : ""}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Payments</CardTitle></CardHeader>
            <CardContent className="text-sm">
              {o.payments.length ? (
                <ul className="space-y-2">{o.payments.map((p, i) => <li key={i} className="flex justify-between gap-2"><span>{paymentLabel(p)} <Badge>{p.status === "succeeded" ? "Completed" : p.status[0]!.toUpperCase() + p.status.slice(1)}</Badge></span><span className="tabular-nums">{formatMoney(p.amountPesewas)}</span></li>)}</ul>
              ) : <p className="text-muted">No payment recorded.</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Timeline</CardTitle></CardHeader>
            <CardContent>
              {o.events.length ? (
                <ol className="space-y-3 border-l-2 border-line pl-4 text-sm">
                  {o.events.map((e, i) => (
                    <li key={i}>
                      <p className="font-semibold text-navy">{ADMIN_STATUS_LABEL[asOrderStatus(e.status)]} {e.customerVisible ? null : <Badge className="ml-1">Internal</Badge>}</p>
                      {e.description ? <p className="text-muted">{e.description}</p> : null}
                      <p className="text-xs text-muted">{formatStoreDate(e.at, true)}</p>
                    </li>
                  ))}
                </ol>
              ) : <p className="text-sm text-muted">No events recorded.</p>}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

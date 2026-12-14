import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney } from "@/lib/money/format";
import { formatAccraDate } from "@/lib/time/format";
import { OrderStatusBadge } from "@/features/orders/components/order-status-badge";
import { CUSTOMER_STATUS_LABEL, asOrderStatus } from "@/features/orders/status";
import { getMyOrder } from "@/features/orders/server/customer-orders";
import { requireViewer } from "@/server/auth/viewer";

export const metadata: Metadata = { title: "Order details" };

export default async function MyOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireViewer(`/account/orders/${id}`);
  const order = await getMyOrder(supabase, id);
  if (!order) notFound();
  const { head, lines, tracking } = order;
  const events = tracking.filter((t) => t.event_status);
  const address = (head.delivery_address ?? {}) as Record<string, string>;
  return (
    <div className="space-y-6">
      <Link href="/account/orders" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-navy hover:underline"><ChevronLeft aria-hidden className="size-4" /> All orders</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Order #{head.order_number}</h2>
        <OrderStatusBadge status={head.status} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Card>
          <CardHeader><CardTitle>Items</CardTitle></CardHeader>
          <CardContent>
            <ul className="divide-y divide-line">
              {lines.map((l) => (
                <li key={`${l.sku}-${l.variant_name}`} className="flex justify-between gap-3 py-3 text-sm">
                  <span className="min-w-0"><span className="font-medium text-navy">{l.product_name}</span><span className="block text-muted">{l.variant_name} × {l.quantity}</span></span>
                  <span className="font-semibold">{formatMoney(l.line_total_pesewas ?? 0)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatMoney(head.subtotal_pesewas ?? 0)}</dd></div>
              <div className="flex justify-between"><dt>Delivery</dt><dd>{formatMoney(head.delivery_fee_pesewas ?? 0)}</dd></div>
              {head.discount_pesewas ? <div className="flex justify-between"><dt>Discount</dt><dd>-{formatMoney(head.discount_pesewas)}</dd></div> : null}
              <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{formatMoney(head.total_pesewas ?? 0)}</dd></div>
            </dl>
          </CardContent>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Tracking</CardTitle></CardHeader>
            <CardContent>
              {tracking[0]?.tracking_number ? <p className="mb-3 text-sm">Tracking reference: <strong>{tracking[0].tracking_number}</strong></p> : null}
              {events.length ? (
                <ol className="space-y-3 border-l-2 border-line pl-4">
                  {events.map((e, i) => (
                    <li key={i} className="text-sm">
                      <p className="font-semibold text-navy">{CUSTOMER_STATUS_LABEL[asOrderStatus(e.event_status)]}</p>
                      {e.description ? <p className="text-muted">{e.description}</p> : null}
                      {e.event_time ? <p className="text-xs text-muted">{formatAccraDate(e.event_time, true)}</p> : null}
                    </li>
                  ))}
                </ol>
              ) : <p className="text-sm text-muted">No updates yet. We will show each step here as it happens.</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Delivery address</CardTitle></CardHeader>
            <CardContent className="text-sm">
              {Object.keys(address).length ? (
                <address className="not-italic">
                  {[address.recipient_name, address.address_line, address.city, address.region, address.digital_address, address.phone].filter(Boolean).map((v) => <span key={v} className="block">{v}</span>)}
                </address>
              ) : <p className="text-muted">Not recorded.</p>}
              <p className="mt-3 text-xs text-muted">Ordered {head.created_at ? formatAccraDate(head.created_at, true) : ""}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

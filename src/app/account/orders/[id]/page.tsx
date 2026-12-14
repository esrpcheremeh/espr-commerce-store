import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { dbProgress } from "@/features/orders/local-orders";
import { OrderReceipt } from "@/features/orders/components/order-receipt";
import { OrderTracking } from "@/features/orders/components/order-tracking";
import { OrderQr, ReceiptActions, ShareReceiptLink } from "@/features/orders/components/receipt-tools";
import { getMyOrder } from "@/features/orders/server/customer-orders";
import { orderLinkUrl } from "@/features/orders/server/order-link";
import { requireViewer } from "@/server/auth/viewer";

export const metadata: Metadata = { title: "Order details" };

/** A signed-in customer's order: the same tracking and receipt as the order page (constitution section 14). */
export default async function MyOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireViewer(`/account/orders/${id}`);
  const order = await getMyOrder(supabase, id);
  if (!order?.db) notFound();
  const p = dbProgress({ ...order, db: order.db });
  const url = orderLinkUrl(order);
  return (
    <div className="space-y-4">
      <Link href="/account/orders" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-navy hover:underline print:hidden"><ChevronLeft aria-hidden className="size-4" /> All orders</Link>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <OrderTracking order={order} progress={p} />
        <OrderReceipt order={order} paymentState={p.payment} qr={url ? <OrderQr url={url} /> : undefined} actions={<>{url ? <ShareReceiptLink url={url} number={order.number} className="mb-2" /> : null}<ReceiptActions /></>} />
      </div>
    </div>
  );
}

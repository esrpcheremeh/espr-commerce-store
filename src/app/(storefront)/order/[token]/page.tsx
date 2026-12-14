import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { dbProgress } from "@/features/orders/local-orders";
import { OrderReceipt } from "@/features/orders/components/order-receipt";
import { OrderTracking } from "@/features/orders/components/order-tracking";
import { orderFromLink } from "@/features/orders/server/order-link";

export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

/**
 * Private order link (receipt QR code and receipt email): one order's status and receipt, read only,
 * without the street address or phone number. A wrong or edited link shows "not found".
 */
export default async function OrderLinkPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const order = await orderFromLink(decodeURIComponent(token));
  if (!order?.db) notFound();
  const p = dbProgress({ ...order, db: order.db });
  return (
    <div className="container-page py-5 md:py-8">
      <div className="mx-auto grid max-w-5xl gap-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <OrderTracking order={order} progress={p} />
        <OrderReceipt order={order} paymentState={p.payment} address="city" />
      </div>
      <div className="mx-auto mt-4 max-w-5xl"><Button asChild variant="outline"><Link href="/products">Continue shopping</Link></Button></div>
    </div>
  );
}
